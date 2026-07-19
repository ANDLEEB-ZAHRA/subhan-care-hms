import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Send, User } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { sendPasswordResetEmail, sendPatientOTP } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toasts, addToast, removeToast } = useToast();

  // Get portal type from location state or default to 'staff'
  const portalType = (location.state?.portalType as 'staff' | 'patient') || 'staff';

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const validate = () => {
    if (!email.trim()) return 'Email address is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) { setEmailError(err); return; }

    setLoading(true);
    try {
      if (portalType === 'patient') {
        // Patient: Send OTP
        await sendPatientOTP(email);
        setSent(true);
        addToast('success', 'OTP sent to your email! Check your inbox.');

        // Navigate to patient OTP verification after success
        setTimeout(() => {
          navigate('/patient-otp-verify', {
            state: {
              email,
              portalType: 'patient',
              isPatientOTP: true,
              type: 'patient_reset'
            }
          });
        }, 1500);
      } else {
        // Staff: Send reset email
        await sendPasswordResetEmail(email);
        setSent(true);
        addToast('success', 'Password reset email sent! Check your inbox.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset email.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  // Determine back route based on portal type
  const getBackRoute = () => {
    return portalType === 'patient' ? '/patient-login' : ROUTES.STAFF_LOGIN;
  };

  // Determine title and subtitle based on portal type
  const getTitle = () => {
    return portalType === 'patient' ? 'Patient Password Reset' : 'Reset Password';
  };

  const getSubtitle = () => {
    return portalType === 'patient'
      ? 'Enter your email and we\'ll send you a verification code'
      : 'Enter your email and we\'ll send you a reset link';
  };

  const getBackLabel = () => {
    return portalType === 'patient' ? 'Back to Patient Login' : 'Back to Staff Login';
  };

  if (sent && portalType === 'staff') {
    return (
      <>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <AuthLayout
          title="Check Your Email"
          subtitle="We've sent you a password reset link"
          portalType="staff"
          backLink={{ label: getBackLabel(), to: getBackRoute() }}
        >
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail size={28} className="text-primary-600" />
            </div>
            <p className="text-slate-600 text-sm mb-2">
              We sent a reset link to <strong className="text-slate-800">{email}</strong>
            </p>
            <p className="text-slate-500 text-xs mb-6">
              The link will expire in 15 minutes. Check your spam folder if you don't see it.
            </p>
            <Button
              fullWidth
              variant="outline"
              onClick={() => navigate(ROUTES.OTP_VERIFY, { state: { email, portalType: 'staff' } })}
            >
              Enter OTP Code Instead
            </Button>
            <button
              onClick={() => { setSent(false); setEmail(''); }}
              className="mt-3 text-sm text-slate-500 hover:text-primary-600 transition-colors"
            >
              Resend email
            </button>
          </div>
        </AuthLayout>
      </>
    );
  }

  // Patient sent state (auto-navigates to OTP)
  if (sent && portalType === 'patient') {
    return (
      <>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <AuthLayout
          title="Check Your Email"
          subtitle="We've sent you a verification code"
          portalType="patient"
          backLink={{ label: getBackLabel(), to: getBackRoute() }}
        >
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail size={28} className="text-emerald-600" />
            </div>
            <p className="text-slate-600 text-sm mb-2">
              We sent a verification code to <strong className="text-slate-800">{email}</strong>
            </p>
            <p className="text-slate-500 text-xs mb-6">
              The code will expire in 10 minutes. Check your spam folder if you don't see it.
            </p>
            <Button
              fullWidth
              variant="outline"
              onClick={() => navigate('/patient-otp-verify', {
                state: {
                  email,
                  portalType: 'patient',
                  isPatientOTP: true,
                  type: 'patient_reset'
                }
              })}
              className="border-emerald-500 text-emerald-600 hover:bg-emerald-50"
            >
              Enter OTP Code
            </Button>
            <button
              onClick={async () => {
                try {
                  await sendPatientOTP(email);
                  addToast('success', 'New OTP sent to your email');
                } catch {
                  addToast('error', 'Failed to resend OTP');
                }
              }}
              className="mt-3 text-sm text-slate-500 hover:text-emerald-600 transition-colors"
            >
              Resend Code
            </button>
          </div>
        </AuthLayout>
      </>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title={getTitle()}
        subtitle={getSubtitle()}
        portalType={portalType}
        backLink={{ label: getBackLabel(), to: getBackRoute() }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {/* Portal type indicator */}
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

          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder={portalType === 'patient' ? 'Enter your registered patient email' : 'Enter your registered staff email'}
            value={email}
            onChange={e => { setEmail(e.target.value); setEmailError(''); }}
            error={emailError}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
            className={portalType === 'patient' ? 'focus:ring-emerald-200 focus:border-emerald-500' : ''}
          />

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            icon={<Send size={16} />}
            className={`mt-2 ${portalType === 'patient' ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25' : ''}`}
            variant={portalType === 'patient' ? 'secondary' : 'primary'}
          >
            {loading
              ? portalType === 'patient' ? 'Sending OTP...' : 'Sending...'
              : portalType === 'patient' ? 'Send Verification Code' : 'Send Reset Link'
            }
          </Button>
        </form>

        <div className="mt-4 text-center space-y-2">
          {portalType === 'patient' ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/patient-otp-verify', {
                  state: {
                    email,
                    portalType: 'patient',
                    isPatientOTP: true,
                    type: 'patient_reset'
                  }
                })}
                className="text-sm text-slate-500 hover:text-emerald-600 transition-colors"
              >
                Have an OTP code? Enter it here
              </button>
              <div className="text-xs text-slate-400">
                <p>Don't have an account? <button onClick={() => navigate('/patient-signup')} className="text-emerald-600 hover:text-emerald-700 font-medium">Sign up</button></p>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate(ROUTES.OTP_VERIFY, { state: { email, portalType: 'staff' } })}
                className="text-sm text-slate-500 hover:text-primary-600 transition-colors"
              >
                Have an OTP code? Enter it here
              </button>
              <div className="text-xs text-slate-400">
                <p>Are you a patient? <button onClick={() => navigate('/patient-forgot-password', { state: { portalType: 'patient' } })} className="text-emerald-600 hover:text-emerald-700 font-medium">Patient portal →</button></p>
              </div>
            </>
          )}
        </div>
      </AuthLayout>
    </>
  );
}