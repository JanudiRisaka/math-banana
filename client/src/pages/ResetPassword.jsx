/* Defines the page for handling the password reset process,
including OTP verification and setting a new password.*/
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Lock, Mail, Sparkles, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Layout/Button';
import { authErrorMessage, emailSchema, newPasswordSchema } from '../components/Auth/authFormValidation';
import { useAuth } from '../context/AuthContext';
import { OtpInput } from '../components/Auth/OtpInput';
import PasswordStrengthMeter from '../components/Auth/PasswordStrengthMeter';

export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const { sendResetOtp, resetPassword } = useAuth();

  const handleLogoClick = () => {
    navigate('/');
  };

  const handleSendVerification = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const address = emailSchema.parse(email.trim());
      const response = await sendResetOtp(address);

      if (response.success) {
        setEmail(address);
        setOtp('');
        setOtpSent(true);
      } else {
        setError(authErrorMessage(response.message, 'Could not send the verification code. Please try again.'));
      }
    } catch (err) {
      setError(authErrorMessage(err, 'Could not send the verification code. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');

    if (otp.length !== 6) {
      setError('Enter the six-digit code from your email.');
      return;
    }
    const password = newPasswordSchema.safeParse(newPassword);
    if (!password.success) {
      setError(authErrorMessage(password.error));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await resetPassword(email, otp, newPassword);
      if (response.success) {
        navigate('/signin');
      } else {
        setError(authErrorMessage(response.message, 'Could not reset your password. Please try again.'));
      }
    } catch (err) {
      setError(authErrorMessage(err, 'Could not reset your password. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-auto flex flex-col items-center justify-center bg-cover bg-center">
      <div className="absolute inset-0 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <Button
          variant="ghost"
          className="absolute left-4 top-4 text-white hover:text-yellow-400 z-20"
          onClick={() => navigate('/signin')}
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Sign In
        </Button>

        <div className="p-8 rounded-lg bg-white/5 backdrop-blur-md border border-white/10 shadow-xl">
          <div className="flex items-center justify-center my-8">
            <button
              onClick={handleLogoClick}
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <Sparkles className="w-8 h-8 text-yellow-400" />
              <h1 className="text-3xl font-bold text-white font-serif">Math Banana</h1>
            </button>
          </div>

          <h2 className="text-2xl font-bold text-center text-white mb-2">
          {otpSent ? 'Reset Password' : 'Forgot Password'}
        </h2>
        <p className="text-center text-gray-300 mb-8">
          {otpSent
            ? `Enter the code sent to ${email} and choose a new password.`
            : 'Enter your email and we\'ll send you a verification code'}
        </p>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              role="alert"
              className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-center"
            >
              {error}
            </motion.div>
          )}

<form noValidate onSubmit={otpSent ? handlePasswordReset : handleSendVerification} onChange={() => setError('')} className="space-y-6">
          {!otpSent ? (
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-yellow-400/50"
                  placeholder="Enter your email"
                  required
                  autoComplete="email"
                />
              </div>
            </div>
          ) : (
            <>
              <OtpInput value={otp} onChange={setOtp} />

              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    id="newPassword"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-yellow-400/50"
                    placeholder="Enter new password"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    aria-controls="newPassword"
                    onClick={() => setShowNewPassword(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-gray-300 hover:text-yellow-400 focus-visible:outline focus-visible:outline-yellow-400"
                  >
                    {showNewPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                  </button>
                </div>
                {newPassword && <PasswordStrengthMeter password={newPassword} />}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-yellow-400/50"
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Hide password confirmation' : 'Show password confirmation'}
                    aria-controls="confirmPassword"
                    onClick={() => setShowConfirmPassword(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-gray-300 hover:text-yellow-400 focus-visible:outline focus-visible:outline-yellow-400"
                  >
                    {showConfirmPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                  </button>
                </div>
                {confirmPassword && (
                  <div className="mt-2 text-sm">
                    {confirmPassword === newPassword ? (
                      <div className="flex items-center text-green-500">
                        <Check className="w-4 h-4 mr-2" />
                        Passwords match
                      </div>
                    ) : (
                      <div className="flex items-center text-red-500">
                        <X className="w-4 h-4 mr-2" />
                        Passwords do not match
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          <Button
            type="submit"
            variant="fantasy"
            className="w-full py-2 flex items-center justify-center"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : otpSent ? (
              'Reset Password'
            ) : (
              'Send Verification Code'
            )}
          </Button>
          {otpSent && (
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={isLoading}
              className="w-full text-sm text-yellow-400 hover:text-yellow-300 disabled:opacity-50"
            >
              Resend verification code
            </button>
          )}
        </form>

          <p className="text-center text-gray-400 text-sm mt-6">
            Remember your password?{' '}
            <Link
              to="/signin"
              className="text-yellow-400 hover:text-yellow-300 font-semibold"
            >
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}