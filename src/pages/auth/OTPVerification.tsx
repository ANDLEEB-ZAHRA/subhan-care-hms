import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KeyRound, RefreshCw, Mail, ArrowLeft } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import { ROUTES } from '../../constants';
import { verifyOTP, sendPasswordResetOTP } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

const OTP_LENGTH = 6;
const RESEND_COUNTDOWN = 60;

export default function OTPVerification() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toasts, addToast, removeToast } = useToast();

  const state = location.state as {
    email?: string;
    portalType?: string;
    type?: 'reset' | 'verify';
  } | null;

  const email = state?.email ?? '';
  const portalType = state?.portalType ?? 'patient';
  const type = state?.type ?? 'reset';

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COUNTDOWN);
  const [error, setError] = useState('');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const char = value.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = char;
    setOtp(newOtp);
    setError('');
    if (char && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otp[index]) {
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const newOtp = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, i) => { newOtp[i] = ch; });
    setOtp(newOtp);
    const nextIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[nextIdx]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < OTP_LENGTH) { setError('Please enter all 6 digits'); return; }
    if (!email) { setError('Email is missing. Go back and try again.'); return; }

    setLoading(true);
    try {
      await verifyOTP(email, code, type === 'reset' ? 'recovery' : 'email');
      addToast('success', 'Code verified successfully!');

      if (type === 'reset') {
        navigate(ROUTES.RESET_PASSWORD, { state: { email, portalType } });
      } else {
        navigate(ROUTES.AUTH_SUCCESS, { state: { portalType } });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid or expired code. Try again.';
      setError(msg);
      addToast('error', 'Verification failed. Please check your code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || !email) return;
    setCountdown(RESEND_COUNTDOWN);
    setOtp(Array(OTP_LENGTH).fill(''));
    setError('');
    try {
      await sendPasswordResetOTP(email);
      addToast('success', 'A new code has been sent to your email.');
    } catch {
      addToast('error', 'Failed to resend. Please try again.');
    }
  };

  const backTo = portalType === 'staff' ? ROUTES.STAFF_LOGIN : ROUTES.PATIENT_LOGIN;

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title={type === 'reset' ? 'Reset Password Code' : 'Verify Your Email'}
        subtitle={email ? `We sent a 6-digit code to ${email}` : 'Enter your 6-digit verification code'}
        portalType={portalType as 'staff' | 'patient'}
        backLink={{ label: 'Back', to: type === 'reset' ? ROUTES.FORGOT_PASSWORD : backTo }}
      >
        <form onSubmit={handleVerify} className="flex flex-col items-center gap-5">
          {/* Email badge */}
          {email && (
            <div className="flex items-center gap-2 bg-primary-50 border border-primary-100 rounded-full px-4 py-2">
              <Mail size={14} className="text-primary-600 shrink-0" />
              <span className="text-sm text-primary-800 font-medium truncate">{email}</span>
            </div>
          )}

          <div className="w-14 h-14 bg-primary-50 rounded-full flex items-center justify-center">
            <KeyRound size={26} className="text-primary-600" />
          </div>

          {/* OTP Boxes */}
          <div className="flex gap-2.5 justify-center" onPaste={handlePaste}>
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={el => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                aria-label={`Digit ${i + 1}`}
                className={[
                  'w-11 h-12 text-center text-xl font-bold rounded-card border-2 bg-white',
                  'transition-all duration-200 focus:outline-none focus:ring-2',
                  error
                    ? 'border-danger-400 focus:ring-danger-200 text-danger-700'
                    : digit
                      ? 'border-primary-500 focus:ring-primary-200 text-primary-800'
                      : 'border-slate-200 focus:ring-primary-200 focus:border-primary-500 text-slate-800',
                ].join(' ')}
              />
            ))}
          </div>

          {error && (
            <p className="text-sm text-danger-500 font-medium text-center -mt-2">{error}</p>
          )}

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            variant={portalType === 'patient' ? 'secondary' : 'primary'}
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </Button>

          {/* Resend */}
          <div className="text-center">
            <p className="text-sm text-slate-500 mb-1.5">Didn't receive it?</p>
            <button
              type="button"
              onClick={handleResend}
              disabled={countdown > 0}
              className={[
                'inline-flex items-center gap-1.5 text-sm font-medium transition-colors',
                countdown > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-primary-600 hover:text-primary-700',
              ].join(' ')}
            >
              <RefreshCw size={14} />
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend Code'}
            </button>
          </div>

          <p className="text-xs text-slate-400 text-center">
            The code expires in 10 minutes. Check your spam folder if not received.
          </p>
        </form>
      </AuthLayout>
    </>
  );
}
