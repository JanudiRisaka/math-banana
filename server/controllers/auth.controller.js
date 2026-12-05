// This file contains functions for handling user authentication (signup, signin, logout, OTP verification, etc.)
import User from '../models/user.model.js';
import jwt from 'jsonwebtoken';
import { randomInt, timingSafeEqual } from 'node:crypto';
import bcryptjs from "bcryptjs";
import { sendEmail } from '../config/nodemailer.js';
import { clearPendingSignup, getPendingSignup, setPendingSignup } from '../utils/pendingSignup.js';
import { error } from 'console';

const OTP_TTL_MS = 5 * 60 * 1000;
const SIGNUP_REQUIRED = 'Open Sign Up to start or restart your email verification.';

async function findOtpUser(email) {
	const address = email.trim();
	const user = await User.findOne({ email: address });
	const lowercase = address.toLowerCase();
	return user || (address !== lowercase ? User.findOne({ email: lowercase }) : null);
}

async function getOrCreateOtp(user, codeField, expiryField, accountFilter = {}) {
	const now = Date.now();
	if (user[codeField] && user[expiryField] > now) {
		return user[codeField];
	}

	const filter = { _id: user._id, ...accountFilter };
	const updated = await User.findOneAndUpdate(
		{
			...filter,
			$or: [
				{ [expiryField]: { $lte: now } },
				{ [expiryField]: { $exists: false } },
				{ [codeField]: { $in: ['', null] } }
			]
		},
		{ $set: { [codeField]: String(randomInt(100000, 1000000)), [expiryField]: now + OTP_TTL_MS } },
		{ returnDocument: 'after' }
	);
	const current = updated || await User.findOne(filter);
	return current?.[expiryField] > Date.now() ? current[codeField] : null;
}

async function sendOtpEmail(res, mail) {
	try {
		await sendEmail(mail);
		return res.json({ success: true, message: 'OTP sent to your email' });
	} catch (error) {
		console.error('OTP email delivery failed:', error.code || error.name);
		return res.status(502).json({
			success: false,
			message: 'Could not send the verification code. Please try again.'
		});
	}
}

// User Registration (signup)
export const signup = async (req, res) => {

	const { username, email, password, confirmPassword } = req.body;

	// Validate required fields
	if (![username, email, password, confirmPassword].every(value => typeof value === 'string' && value.trim())) {
		return res.json({
			success: false,
			message: 'All the fields required'
		})
	}

 	// Check password match
	if (password !== confirmPassword) {
		return res.status(400).json({
		  success: false,
		  message: "Passwords do not match",
		  field: "confirmPassword"
		});
	}

	// Validate username length
	if (username.trim().length < 3 || username.trim().length > 30) {
		return res.status(400).json({
		  success: false,
		  message: "Username must be between 3 and 30 characters"
		});
	}

	const address = email.trim().toLowerCase();
	if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
		return res.status(400).json({ success: false, message: 'Invalid email format' });
	}

	try {
		const existingUser = await findOtpUser(email);
		if (existingUser) {
			return res.status(409).json({ success: false, message: 'An account already exists for this email.' });
		}

		const hashedPassword = await bcryptjs.hash(password, 10);
		setPendingSignup(res, { username: username.trim(), email: address, password: hashedPassword });
		return res.status(202).json({
			success: true,
			message: 'Verify your email to finish signing up.',
			email: address
		});
	} catch (error) {
		console.error('Signup failed:', error.name, error.cause?.code || error.code || '');
		if (['MongoServerSelectionError', 'MongooseServerSelectionError', 'MongoNetworkError',
			'MongoNetworkTimeoutError', 'MongoNotConnectedError'].includes(error.name)) {
			return res.status(503).json({
				success: false,
				message: 'The database is temporarily unavailable. Please try again.'
			});
		}
		return res.status(500).json({ success: false, message: 'Could not create your account. Please try again.' });
	}
};

// User Signin (Login)
export const signin = async (req, res) => {

	const { email, password } = req.body;

	// Validate required fields
	if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
		return res.json({
			success: false,
			message: 'Email and password are required'
		})
	}

	try {
		// Find the user by email
		const user = await User.findOne({email});

		if (!user) {
			return res.json({
				success: false,
				message: 'Incorrect email or password. Check your details and try again.'
			});
		}

		// Verify password correctness
		const isPasswordMatch = await bcryptjs.compare(password, user.password);

		if (!isPasswordMatch) {
			return res.json({ success: false, message: 'Incorrect email or password. Check your details and try again.' });
		}

		if (!user.isAccountVerified) {
			return res.status(403).json({
				success: false,
				code: 'EMAIL_VERIFICATION_REQUIRED',
				message: 'Verify your email to finish signing up.'
			});
		}

	// Generate JWT token for the session
	const token = jwt.sign(
		{ userId: user._id },
		process.env.JWT_SECRET,
		{ expiresIn: '7h' }
	);

	 // Set token in a secure cookie
	res.cookie('token', token, {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
		maxAge: 7 * 24 * 60 * 60 * 1000
	});

		res.json({success: true});

	} catch (error) {
		console.error('Sign-in failed:', error.name, error.cause?.code || error.code || '');
		return res.status(500).json({ success: false, message: 'Could not sign in. Please try again.' });
	}
};

// User Logout
export const logout = async (req, res) => {
	try {
		// Clear authentication cookie
		res.clearCookie('token' ,  {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
		});

		return res.json({ success: true, message: "Logged out successfully" });

	} catch {
		return res.json({ success: false, message: error.message });
	}
};

async function sendVerificationCode(res, email, otp) {
	return sendOtpEmail(res, {
		to: email,
		subject: 'Account Verification OTP',
		text: `Your OTP is ${otp}. It is valid for up to 5 minutes.`
	});
}

// Send Verification OTP to User's Email
export const sendVerifyOtp = async (req, res) => {
	const { email } = req.body;
	if (typeof email !== 'string' || !email.trim()) {
		return res.status(400).json({ success: false, message: 'Email is required' });
	}

	try {
		const user = await findOtpUser(email);
		if (user?.isAccountVerified) {
			return res.json({ success: false, message: 'Account already verified' });
		}

		const pending = getPendingSignup(req, email);
		if (!user && pending) {
			const now = Date.now();
			if (!pending.otp || pending.otpExpiresAt <= now) {
				pending.otp = String(randomInt(100000, 1000000));
				pending.otpExpiresAt = Math.min(now + OTP_TTL_MS, pending.expiresAt);
				setPendingSignup(res, pending);
			}
			return await sendVerificationCode(res, pending.email, pending.otp);
		}
		if (!user) {
			return res.status(404).json({ success: false, message: SIGNUP_REQUIRED });
		}

		const otp = await getOrCreateOtp(user, 'verifyOtp', 'verifyOtpExpireAt', {
			isAccountVerified: { $ne: true }
		});
		if (!otp) {
			return res.status(409).json({ success: false, message: 'Please check your account status and try again.' });
		}
		return await sendVerificationCode(res, user.email, otp);
	} catch (error) {
		console.error('Sending verification code failed:', error.name, error.code || '');
		return res.status(500).json({ success: false, message: 'Could not send the verification code. Please try again.' });
	}
};

function finishVerification(res, user) {
	const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7h' });
	res.cookie('token', token, {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
		maxAge: 7 * 24 * 60 * 60 * 1000
	});
	clearPendingSignup(res);
	res.json({
		success: true,
		message: 'Email verified successfully',
		user: { id: user._id, username: user.username, email: user.email }
	});

	void sendEmail({
		to: user.email,
		subject: 'Welcome to Math Banana!',
		text: `Welcome ${user.username}! Your account has been successfully verified.`
	}).catch(error => {
		console.warn('Welcome email delivery failed:', error.code || error.name);
	});
}

// Verify User Email using OTP
export const verifyEmail = async (req, res) => {
	const { email, otp } = req.body;

	if (typeof email !== 'string' || !email.trim() || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
		return res.json({ success: false, message: 'Missing Details' });
	}

	try {
		const existingUser = await findOtpUser(email);
		if (!existingUser) {
			const pending = getPendingSignup(req, email);
			if (!pending) {
				return res.status(404).json({ success: false, message: SIGNUP_REQUIRED });
			}
			if (!pending.otp || !timingSafeEqual(Buffer.from(pending.otp), Buffer.from(otp))) {
				return res.json({ success: false, message: 'Invalid OTP' });
			}
			if (pending.otpExpiresAt <= Date.now()) {
				return res.json({ success: false, message: 'OTP expired' });
			}

			const user = await User.create({
				username: pending.username,
				email: pending.email,
				password: pending.password,
				isAccountVerified: true
			});
			return finishVerification(res, user);
		}

		// Accounts created by older versions can still finish verification.
		if (existingUser.isAccountVerified) {
			return res.status(409).json({ success: false, message: 'Account already verified. Please sign in.' });
		}
		if (existingUser.verifyOtp !== otp) {
			return res.json({ success: false, message: 'Invalid OTP' });
		}
		if (existingUser.verifyOtpExpireAt <= Date.now()) {
			return res.json({ success: false, message: 'OTP expired' });
		}

		const result = await User.updateOne(
			{ _id: existingUser._id, isAccountVerified: { $ne: true }, verifyOtp: otp, verifyOtpExpireAt: { $gt: Date.now() } },
			{ $set: { isAccountVerified: true, verifyOtp: '', verifyOtpExpireAt: 0 } }
		);
		if (!result.matchedCount) {
			return res.json({ success: false, message: 'OTP has expired or changed. Use the latest code.' });
		}
		return finishVerification(res, existingUser);
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({ success: false, message: 'Account already verified. Please sign in.' });
		}
		console.error('Email verification failed:', error.name, error.code || '');
		return res.status(500).json({ success: false, message: 'Could not verify your email. Please try again.' });
	}
};

// Check if User is Authenticated (used by middleware)
export const isAuthenticated = async (req, res) => {
	try {
		// The userAuth middleware should already validate the token
	  	res.json({
		success: true,
		user: req.user // From userAuth middleware
	  });
	} catch (error) {
	  res.status(500).json({
		success: false,
		message: error.message
	  });
	}
}

// Send Password Reset OTP
export const sendResetOtp = async (req, res) => {
	const {email} = req.body;

	if (typeof email !== 'string' || !email.trim()) {
		return res.status(400).json({ success: false, message: 'Email is required' });
	}

	try {
		const user = await findOtpUser(email);

		if(!user) {
			return res.json({success:false, message: 'User not found'})
		}

		const otp = await getOrCreateOtp(user, 'resetOtp', 'resetOtpExpiredAt');
		if (!otp) {
			return res.status(409).json({ success: false, message: 'Please request a new password reset code.' });
		}

		return await sendOtpEmail(res, {
			to: user.email,
			subject: 'Password Reset OTP',
			text: `Your password reset OTP is ${otp}. It is valid for up to 5 minutes.`
		});

	} catch (error) {
		return res.json({ success: false, message: error.message });
	}
}

// Reset User Password using OTP
export const resetPassword = async (req, res) => {
	const {email, otp, newPassword} = req.body;

	if (typeof email !== 'string' || !email.trim() || typeof otp !== 'string' || !/^\d{6}$/.test(otp) || typeof newPassword !== 'string' || !newPassword) {
		return res.json({ success: false, message: 'Email, OTP, and new password are required' });
	}

	if (newPassword.length < 8) {
		return res.status(400).json({ success: false, message: 'Use at least 8 characters for your password.' });
	}

	try {
		const user = await findOtpUser(email);

		if(!user) {
			return res.json({ success: false, message: 'User not found' });
		}

		if (user.resetOtp === "" || user.resetOtp !== otp) {
			return res.json({ success: false, message: 'Invalid OTP' });
		}

		if (user.resetOtpExpiredAt <= Date.now()) {
			return res.json({ success: false, message: 'OTP expired' });
		}

		 // Hash new password and update user record
		const hashedPassword = await bcryptjs.hash(newPassword, 10);

		const result = await User.updateOne(
			{ _id: user._id, resetOtp: otp, resetOtpExpiredAt: { $gt: Date.now() } },
			{ $set: { password: hashedPassword, resetOtp: '', resetOtpExpiredAt: 0 } }
		);
		if (!result.matchedCount) {
			return res.json({ success: false, message: 'OTP has expired or changed. Use the latest code.' });
		}

		return res.json({ success: true, message: 'Password has been reset successfully' });

	} catch (error) {
		return res.json({ success: false, message: error.message });
	}
}