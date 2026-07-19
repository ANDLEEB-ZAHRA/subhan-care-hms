import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KeyRound, RefreshCw, Mail, User } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import { ROUTES } from '../../constants';
import { verifyOTP, sendPasswordResetOTP, verifyPatientOTP, sendPatientOTP, verifyPatientResetOTP } from '../../services/authService';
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
    type?: 'reset' | 'verify' | 'patient_login' | 'patient_reset';
    portalType?: 'staff' | 'patient';
    isPatientOTP?: boolean;
  } | null;

  const email = state?.email ?? '';
  const type = state?.type ?? 'reset';
  const portalType = state?.portalType ?? 'staff';
  const isPatientOTP = state?.isPatientOTP ?? false;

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
      // Handle Patient OTP Verification
      if (isPatientOTP || portalType === 'patient') {
        if (type === 'patient_reset') {
          // Password reset verification
          const result = await verifyPatientResetOTP(email, code);
          if (result.success) {
            addToast('success', 'OTP verified! Please set your new password.');
            navigate('/patient-reset-password', { state: { email } });
          } else {
            setError('Invalid or expired OTP. Please try again.');
            addToast('error', 'Verification failed. Please check your code.');
          }
        } else {
          // Patient login verification
          const result = await verifyPatientOTP(email, code);
          if (result.success) {
            addToast('success', 'Welcome back!');
            navigate('/patient-dashboard');
          } else {
            setError('Invalid or expired OTP. Please try again.');
            addToast('error', 'Verification failed. Please check your code.');
          }
        }
        setLoading(false);
        return;
      }

      // Handle Staff OTP Verification (existing logic)
      await verifyOTP(email, code, type === 'reset' ? 'recovery' : 'email');
      addToast('success', 'Code verified successfully!');

      if (type === 'reset') {
        navigate(ROUTES.RESET_PASSWORD, { state: { email } });
      } else {
        navigate(ROUTES.AUTH_SUCCESS);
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
      if (isPatientOTP || portalType === 'patient') {
        // Patient resend
        await sendPatientOTP(email);
        addToast('success', 'A new code has been sent to your email.');
      } else {
        // Staff resend
        await sendPasswordResetOTP(email);
        addToast('success', 'A new code has been sent to your email.');
      }
    } catch {
      addToast('error', 'Failed to resend. Please try again.');
    }
  };

  // Determine back route based on portal type
  const getBackRoute = () => {
    if (portalType === 'patient') {
      return type === 'patient_reset' ? '/patient-forgot-password' : '/patient-login';
    }
    return type === 'reset' ? ROUTES.FORGOT_PASSWORD : ROUTES.STAFF_LOGIN;
  };

  // Determine title based on portal type
  const getTitle = () => {
    if (portalType === 'patient') {
      return 'Patient Verification';
    }
    return type === 'reset' ? 'Reset Password Code' : 'Verify Your Email';
  };

  // Determine subtitle based on portal type
  const getSubtitle = () => {
    const action = type === 'reset' || type === 'patient_reset' ? 'reset your password' : 'verify your identity';
    return email ? `We sent a 6-digit code to ${email} to ${action}` : 'Enter your 6-digit verification code';
  };

  // Get back label
  const getBackLabel = () => {
    return portalType === 'patient' ? 'Back to Login' : 'Back';
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title={getTitle()}
        subtitle={getSubtitle()}
        portalType={portalType}
        backLink={{ label: getBackLabel(), to: getBackRoute() }}
      >
        <form onSubmit={handleVerify} className="flex flex-col items-center gap-5">
          {/* Portal badge */}
          <div className={`flex items-center gap-2 rounded-full px-4 py-2 ${portalType === 'patient'
              ? 'bg-emerald-50 border border-emerald-100'
              : 'bg-primary-50 border border-primary-100'
            }`}>
            {portalType === 'patient' ? (
              <User size={14} className="text-emerald-600 shrink-0" />
            ) : (
              <Mail size={14} className="text-primary-600 shrink-0" />
            )}
            <span className={`text-sm font-medium ${portalType === 'patient' ? 'text-emerald-800' : 'text-primary-800'
              }`}>
              {portalType === 'patient' ? 'Patient Portal' : 'Staff Portal'}
            </span>
          </div>

          {/* Email badge */}
          {email && (
            <div className={`flex items-center gap-2 rounded-full px-4 py-2 ${portalType === 'patient'
                ? 'bg-emerald-50 border border-emerald-100'
                : 'bg-primary-50 border border-primary-100'
              }`}>
              <Mail size={14} className="text-primary-600 shrink-0" />
              <span className={`text-sm font-medium truncate ${portalType === 'patient' ? 'text-emerald-800' : 'text-primary-800'
                }`}>{email}</span>
            </div>
          )}

          <div className={`w-14 h-14 rounded-full flex items-center justify-center ${portalType === 'patient' ? 'bg-emerald-50' : 'bg-primary-50'
            }`}>
            <KeyRound size={26} className={`${portalType === 'patient' ? 'text-emerald-600' : 'text-primary-600'
              }`} />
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
                      ? portalType === 'patient'
                        ? 'border-emerald-500 focus:ring-emerald-200 text-emerald-800'
                        : 'border-primary-500 focus:ring-primary-200 text-primary-800'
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
            className={portalType === 'patient' ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25' : ''}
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
                countdown > 0 ? 'text-slate-400 cursor-not-allowed' :
                  portalType === 'patient' ? 'text-emerald-600 hover:text-emerald-700' : 'text-primary-600 hover:text-primary-700',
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