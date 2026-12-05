// This file contains functions for handling user authentication (signup, signin, logout, OTP verification, etc.)
import User from '../models/user.model.js';
import jwt from 'jsonwebtoken';
import { randomInt } from 'node:crypto';
import bcryptjs from "bcryptjs";
import { sendEmail } from '../config/nodemailer.js';
import { error } from 'console';

const OTP_TTL_MS = 5 * 60 * 1000;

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
	if (!username || !email || !password || !confirmPassword){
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
	if (username.length < 3) {
		return res.status(400).json({
		  success: false,
		  message: "Username must be at least 3 characters"
		});
	}

	try {
		const existingUser = await User.findOne({ email });
		if (existingUser) {
			return res.status(409).json({ success: false, message: 'An account already exists for this email.' });
		}

		const hashedPassword = await bcryptjs.hash(password, 10);
		const user = new User({ username, email, password: hashedPassword });
		await user.save();

		return res.status(201).json({
			success: true,
			message: 'Verify your email to finish signing up.',
			email: user.email
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({ success: false, message: 'An account already exists for this email.' });
		}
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
	if (!email || !password){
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
				message: "Invalid email"
			});
		}

		// Verify password correctness
		const isPasswordMatch = await bcryptjs.compare(password, user.password);

		if (!isPasswordMatch) {
			return res.json({ success: false, message: "Invalid password" });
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
		res.status(400).json({ success: false, message: error.message });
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

// Send Verification OTP to User's Email
export const sendVerifyOtp = async (req, res) => {
	const { email } = req.body;
	if (typeof email !== 'string' || !email.trim()) {
		return res.status(400).json({ success: false, message: 'Email is required' });
	}

	try {
		const user = await findOtpUser(email);

		if (!user) {
		  return res.status(404).json({
			success: false,
			message: "User not found"
		  });
		}

		if (user.isAccountVerified) {
		  return res.json({
			success: false,
			message: "Account already verified"
		  });
		}

		const otp = await getOrCreateOtp(user, 'verifyOtp', 'verifyOtpExpireAt', {
			isAccountVerified: { $ne: true }
		});
		if (!otp) {
			return res.status(409).json({ success: false, message: 'Please check your account status and try again.' });
		}

		return await sendOtpEmail(res, {
			to: user.email,
			subject: 'Account Verification OTP',
			text: `Your OTP is ${otp}. Verify your account using this OTP. (valid for up to 5 minutes)`
		});

	} catch (error) {
		return res.json({ success: false, message: error.message });
	}
}

// Verify User Email using OTP
export const verifyEmail = async (req, res) => {
	const { email, otp } = req.body;

	if (typeof email !== 'string' || !email.trim() || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
		return res.json({ success: false, message: 'Missing Details'});
	}

	try {
		const user = await findOtpUser(email);

		if(!user) {
			return res.json({ success: false, message: 'User not found'});
		}

		if(user.verifyOtp === '' || user.verifyOtp !== otp) {
			return res.json({ success: false, message: 'Invalid OTP'});
		}

		if(user.verifyOtpExpireAt <= Date.now()) {
			return res.json({ success: false, message: 'OTP expired'});
		}

		// Generate JWT token after successful verification
		const token = jwt.sign(
			{ userId: user._id },
			process.env.JWT_SECRET,
			{ expiresIn: '7h' }
		);

		const result = await User.updateOne(
			{ _id: user._id, verifyOtp: otp, verifyOtpExpireAt: { $gt: Date.now() } },
			{ $set: { isAccountVerified: true, verifyOtp: '', verifyOtpExpireAt: 0 } }
		);
		if (!result.matchedCount) {
			return res.json({ success: false, message: 'OTP has expired or changed. Use the latest code.' });
		}

		res.cookie('token', token, {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
			maxAge: 7 * 24 * 60 * 60 * 1000
		});

		res.json({
			success: true,
			message: "Email verified successfully",
			user: {
			  id: user._id,
			  username: user.username,
			  email: user.email
			}
		});

		void sendEmail({
			to: user.email,
			subject: 'Welcome to Math Banana!',
			text: `Welcome ${user.username}! Your account has been successfully verified.`
		}).catch(error => {
			console.warn('Welcome email delivery failed:', error.code || error.name);
		});

	} catch (error) {
		return res.json({ success: false, message: error.message });
	}
}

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