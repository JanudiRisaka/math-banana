import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const COOKIE_NAME = 'pending_signup';
const SIGNUP_TTL_MS = 30 * 60 * 1000;

function cookieOptions() {
  const secure = process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure, sameSite: secure ? 'none' : 'strict', path: '/api/auth' };
}

function encryptionKey() {
  return hkdfSync('sha256', process.env.JWT_SECRET, '', 'math-banana/pending-signup/v1', 32);
}

export function setPendingSignup(res, signup) {
  const expiresAt = signup.expiresAt ?? Date.now() + SIGNUP_TTL_MS;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify({ ...signup, expiresAt }), 'utf8'), cipher.final()]);
  const value = Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
  res.cookie(COOKIE_NAME, value, { ...cookieOptions(), maxAge: Math.max(0, expiresAt - Date.now()) });
}

export function getPendingSignup(req, email) {
  const value = req.cookies?.[COOKIE_NAME];
  if (!value || value.length > 4096) return null;

  try {
    const packed = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), packed.subarray(0, 12));
    decipher.setAuthTag(packed.subarray(12, 28));
    const data = Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]);
    const signup = JSON.parse(data.toString('utf8'));
    return signup.expiresAt > Date.now() && signup.email === email.trim().toLowerCase() ? signup : null;
  } catch {
    return null;
  }
}

export function clearPendingSignup(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}
