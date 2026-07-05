import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { sendPasswordResetEmail } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toasts, addToast, removeToast } = useToast();
  const portalType = (location.state as { portalType?: 'staff' | 'patient' })?.portalType ?? 'staff';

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
      await sendPasswordResetEmail(email);
      setSent(true);
      addToast('success', 'Password reset email sent! Check your inbox.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset email.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  const backTo = portalType === 'staff' ? ROUTES.STAFF_LOGIN : ROUTES.PATIENT_LOGIN;

  if (sent) {
    return (
      <>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <AuthLayout
          title="Check Your Email"
          subtitle="We've sent you a password reset link"
          backLink={{ label: `Back to ${portalType === 'staff' ? 'Staff' : 'Patient'} Login`, to: backTo }}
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
              onClick={() => navigate(ROUTES.OTP_VERIFY, { state: { email, portalType } })}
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

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Reset Password"
        subtitle="Enter your email and we'll send you a reset link"
        portalType={portalType}
        backLink={{ label: `Back to ${portalType === 'staff' ? 'Staff' : 'Patient'} Login`, to: backTo }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={e => { setEmail(e.target.value); setEmailError(''); }}
            error={emailError}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
          />

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            icon={<Send size={16} />}
            className="mt-2"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate(ROUTES.OTP_VERIFY, { state: { portalType } })}
            className="text-sm text-slate-500 hover:text-primary-600 transition-colors"
          >
            Have an OTP code? Enter it here
          </button>
        </div>
      </AuthLayout>
    </>
  );
}
