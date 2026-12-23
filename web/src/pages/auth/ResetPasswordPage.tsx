import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { authService } from '../../services/authService';
import { extractApiError } from '../../services/apiClient';
import { useToast } from '../../store/ToastContext';
import { isValidEmail, isValidOtp, validatePasswordRules } from '../../utils/validation';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [infoMessage, setInfoMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOtp = async () => {
    setErrorMessage('');
    setInfoMessage('');

    if (!isValidEmail(email)) {
      setErrorMessage('Enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.requestPasswordOtp(email);
      setOtp('');
      setOtpSent(true);
      setInfoMessage(res.message || 'If that email is registered, an OTP has been sent.');
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not send the OTP.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMessage('');
    setInfoMessage('');

    if (!isValidOtp(otp)) {
      setErrorMessage('Enter the 6-digit OTP from your email.');
      return;
    }

    const rules = validatePasswordRules(newPassword);
    if (!rules.isValid) {
      setErrorMessage(
        'Password must be at least 8 characters and include an uppercase letter, a number, and a special character, with no spaces.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('The passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.resetPasswordWithOtp(email, otp, newPassword);
      showToast(res.message || 'Password updated successfully.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Password reset failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (otpSent) {
      void handleResetPassword();
    } else {
      void handleSendOtp();
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle={
        otpSent
          ? 'Enter the 6-digit OTP from your email and choose a new password.'
          : 'Enter your registered email to receive a 6-digit reset code.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}
        {infoMessage && <NoticeBanner tone="success">{infoMessage}</NoticeBanner>}

        <div>
          <label htmlFor="reset-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={otpSent}
              placeholder="Email"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] disabled:bg-[#f7eef2] focus:border-[#6e2961] focus:outline-none"
            />
          </div>
        </div>

        {otpSent && (
          <>
            <div>
              <label htmlFor="reset-otp" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
                6-digit OTP
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-5 text-sm tracking-[0.25em] text-[#12101a] placeholder:tracking-normal placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-new-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
                />
              </div>
            </div>

            <p className="pl-2 text-xs text-[#5a4f61]">
              Use at least 8 characters, including an uppercase letter, a number, and a special character, with no spaces.
            </p>
          </>
        )}

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>
          {otpSent ? 'Verify OTP & Update Password' : 'Send OTP'}
        </Button>

        {otpSent && (
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => void handleSendOtp()}
              disabled={isLoading}
              className="font-semibold text-[#6e2961] hover:underline disabled:opacity-50 cursor-pointer"
            >
              Send a new OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setErrorMessage('');
                setInfoMessage('');
              }}
              className="font-medium text-[#5a4f61] hover:underline cursor-pointer"
            >
              Change email
            </button>
          </div>
        )}

        <div className="pt-2 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6e2961] hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Log In
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
