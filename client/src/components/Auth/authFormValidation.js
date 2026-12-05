import { z } from 'zod';

export const emailSchema = z.string()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address.');

export const newPasswordSchema = z.string().min(8, 'Use at least 8 characters for your password.');

export function authErrorMessage(error, fallback) {
  if (error instanceof z.ZodError) return error.issues[0].message;
  if (error instanceof TypeError) return 'Could not connect to Math Banana. Check your connection and try again.';
  if (error instanceof SyntaxError) return fallback;

  const message = typeof error === 'string' ? error : error?.message;
  if (message === 'Invalid OTP') return 'That code is incorrect. Check your email and try again.';
  if (message === 'OTP expired') return 'That code has expired. Request a new code and try again.';
  return message || fallback;
}
