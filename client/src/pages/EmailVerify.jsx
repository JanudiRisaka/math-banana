// Defines the page where users verify their email address using an OTP sent to them.
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OtpInput } from '../components/Auth/OtpInput';
import { authErrorMessage, emailSchema } from '../components/Auth/authFormValidation';
import { Button } from '../components/Layout/Button';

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
    <div className="mx-auto w-full max-w-md rounded-lg border border-white/10 bg-white/5 p-5 shadow-xl backdrop-blur-md sm:p-8">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Sparkles aria-hidden="true" className="h-7 w-7 text-yellow-400" />
        <p className="font-serif text-2xl font-bold text-white sm:text-3xl">Math Banana</p>
      </div>
      <h1 className="mb-2 text-center text-2xl font-bold text-white">
        Verify Your Email
      </h1>
      <p className="mb-6 text-center text-sm text-gray-300">
        Verify your email to finish signing up.
      </p>

      <form noValidate onSubmit={isOtpSent ? handleSubmit : handleSendOtp} onChange={() => setFormError('')} className="space-y-4">
        {isOtpSent ? (
          <p role="status" className="break-words text-sm text-white">Check your inbox at {email} for the verification code.</p>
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
            <Button
              type="submit"
              disabled={isVerifying || isSending}
              variant="fantasy"
              fullWidth
            >
              {isVerifying ? 'Verifying...' : 'Submit OTP'}
            </Button>
          </>
        )}

        <Button
          type={isOtpSent ? 'button' : 'submit'}
          onClick={isOtpSent ? handleSendOtp : undefined}
          disabled={timeLeft > 0 || isSending || isVerifying}
          variant={isOtpSent ? 'ghost' : 'fantasy'}
          className={isOtpSent ? 'text-white' : undefined}
          fullWidth
        >
          {isSending ? 'Sending OTP…' : timeLeft > 0 ? `Resend OTP in ${timeLeft}s` : isOtpSent ? 'Resend OTP' : 'Send OTP to Verify'}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-yellow-300">
        <Link to="/signup" className="hover:underline">Restart sign up</Link>
        <Link to="/signin" className="hover:underline">Back to sign in</Link>
      </div>
    </div>
  );
};

export default EmailVerify;
