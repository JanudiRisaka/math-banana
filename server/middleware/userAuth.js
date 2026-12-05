// This middleware verifies the JWT from the request cookies and attaches user info to the request.
import jwt from "jsonwebtoken";
import 'dotenv/config';
import User from '../models/user.model.js';
import { SESSION_COOKIE_NAME } from '../utils/sessionCookie.js';

const userAuth = async (req, res, next) => {
    const token = req.cookies[SESSION_COOKIE_NAME];

     // Check if token exists
    if (!token) {
        return res.json({success: false, message: 'Not Authorized. Login Again'});
    }

    try {
        // Verify the token using the secret
        const tokenDecode = jwt.verify(token, process.env.JWT_SECRET);

        if (!tokenDecode.userId) {
            return res.json({ success: false, message: 'Invalid token format' });
        }

        const verifiedUser = await User.exists({ _id: tokenDecode.userId, isAccountVerified: true });
        if (!verifiedUser) {
            return res.status(403).json({
                success: false,
                message: 'A verified account is required.'
            });
        }

        req.user = { userId: tokenDecode.userId };
        next();
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
}

export default userAuth;