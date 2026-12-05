export const SESSION_COOKIE_NAME = 'token';

function sessionCookieOptions() {
  const secure = process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure, sameSite: secure ? 'none' : 'strict', path: '/' };
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...sessionCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
}
