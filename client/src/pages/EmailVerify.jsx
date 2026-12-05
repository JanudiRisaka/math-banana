// Defines the page where users verify their email address using an OTP sent to them.
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OtpInput } from '../components/Auth/OtpInput';
import { authErrorMessage, emailSchema } from '../components/Auth/authFormValidation';

const EmailVerify = () => {
  const [otp, setOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [formError, setFormError] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const { sendVerificationOtp, verifyEmail } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email ?? '');

  // OTP resend timer
  useEffect(() => {
    if (!timeLeft) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleSendOtp = async (event) => {
    event.preventDefault();
    if (isSending || isVerifying || timeLeft > 0) return;
    setIsSending(true);
    setFormError('');

    try {
      const address = emailSchema.parse(email.trim());
      await sendVerificationOtp(address);
      setEmail(address);
      setOtp('');
      setIsOtpSent(true);
      setTimeLeft(60);
    } catch (error) {
      setFormError(authErrorMessage(error, 'Could not send the verification code. Please try again.'));
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSending || isVerifying) return;
    if (otp.length !== 6) {
      setFormError('Enter the six-digit code from your email.');
      return;
    }
    setIsVerifying(true);
    setFormError('');
    try {
      const data = await verifyEmail(email, otp);

      if (data.success) {
        navigate('/');
        window.location.reload();
      } else {
        setFormError(authErrorMessage(data.message, 'Could not verify your email. Please try again.'));
      }

    } catch (error) {
      setFormError(authErrorMessage(error, 'Could not verify your email. Please try again.'));
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#001B3D]/90 to-[#000B1A]/90">
      <div className="w-full max-w-md p-8 bg-white/5 backdrop-blur-lg rounded-xl border border-white/10">
        <h1 className="text-3xl font-bold text-white mb-4 text-center">
          Verify Your Email
        </h1>
        <p className="mb-6 text-center text-sm text-gray-300">
          Verify your email to finish signing up.
        </p>

        <form noValidate onSubmit={isOtpSent ? handleSubmit : handleSendOtp} onChange={() => setFormError('')} className="space-y-6">
          {isOtpSent ? (
            <p role="status" className="text-sm text-green-300">Check your inbox at {email} for the verification code.</p>
          ) : (
            <div>
              <label htmlFor="verification-email" className="block text-sm font-medium text-gray-300 mb-1">
                Email
              </label>
              <input
                id="verification-email"
                type="email"
                autoComplete="email"
                required
                disabled={isSending}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-white/20 bg-white/5 p-3 text-white"
              />
            </div>
          )}

          {formError && <p role="alert" className="text-sm text-red-300">{formError}</p>}

          {isOtpSent && (
            <>
              <OtpInput value={otp} onChange={setOtp} />
              <button
                type="submit"
                disabled={isVerifying || isSending}
                className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg disabled:opacity-50"
              >
                {isVerifying ? 'Verifying...' : 'Submit OTP'}
              </button>
            </>
          )}

          <button
            type={isOtpSent ? 'button' : 'submit'}
            onClick={isOtpSent ? handleSendOtp : undefined}
            disabled={timeLeft > 0 || isSending || isVerifying}
            className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg disabled:opacity-50"
          >
            {isSending ? 'Sending OTP…' : timeLeft > 0 ? `Resend OTP in ${timeLeft}s` : isOtpSent ? 'Resend OTP' : 'Send OTP to Verify'}
          </button>
        </form>
        <div className="mt-4 flex justify-between text-sm text-gray-300">
          <Link to="/signup" className="hover:text-white">Restart sign up</Link>
          <Link to="/signin" className="hover:text-white">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default EmailVerify;