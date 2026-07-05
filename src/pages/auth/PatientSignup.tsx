import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, CheckCircle, ArrowRight } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { signUpWithEmail, resendVerificationEmail } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

interface FormState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

const PW_REQS = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number (0-9)', test: (p: string) => /\d/.test(p) },
  { label: 'Special character (@$!%*?&#)', test: (p: string) => /[@$!%*?&#]/.test(p) },
];

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.fullName.trim() || form.fullName.trim().length < 3)
    errors.fullName = 'Enter your full name (min 3 characters)';
  if (!form.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Please enter a valid email address';
  }
  if (!form.password) {
    errors.password = 'Password is required';
  } else if (!PASSWORD_REGEX.test(form.password)) {
    errors.password = 'Password does not meet all requirements';
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  return errors;
}

export default function PatientSignup() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [form, setForm] = useState<FormState>({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setLoading(true);
    try {
      await signUpWithEmail(form.email, form.password, form.fullName, 'patient');
      setSubmitted(true);
      addToast('success', 'Account created! Check your email for verification.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <AuthLayout
          title="Verify Your Email"
          subtitle={`We sent a verification link to ${form.email}`}
          portalType="patient"
          backLink={{ label: 'Back to Login', to: ROUTES.PATIENT_LOGIN }}
        >
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-secondary-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail size={28} className="text-secondary-600" />
            </div>
            <p className="text-slate-600 text-sm mb-3">
              Click the link in your email to verify your account. After verification, you can sign in.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-card p-3 mb-4">
              <p className="text-xs text-slate-500">Didn't receive it? Check your spam folder or</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerificationEmail(form.email);
                    addToast('success', 'Verification email resent!');
                  } catch {
                    addToast('error', 'Failed to resend. Try again.');
                  }
                }}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium mt-1"
              >
                Resend verification email
              </button>
            </div>
            <Link to={ROUTES.PATIENT_LOGIN}>
              <Button fullWidth size="lg" variant="secondary" icon={<ArrowRight size={16} />}>
                Go to Sign In
              </Button>
            </Link>
          </div>
        </AuthLayout>
      </>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Create Patient Account"
        subtitle="Register to access your medical records and appointments"
        portalType="patient"
        backLink={{ label: 'Already have an account? Sign in', to: ROUTES.PATIENT_LOGIN }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Full Name"
            id="fullName"
            placeholder="Ahmed Khan"
            value={form.fullName}
            onChange={handleChange('fullName')}
            error={errors.fullName}
            leftIcon={<User size={16} />}
            required
            autoFocus
          />

          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder="ahmed@email.com"
            value={form.email}
            onChange={handleChange('email')}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            hint="A verification email will be sent to this address"
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            id="password"
            type={showPw ? 'text' : 'password'}
            placeholder="Create a strong password"
            value={form.password}
            onChange={handleChange('password')}
            error={errors.password}
            leftIcon={<Lock size={16} />}
            rightIcon={showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            onRightIconClick={() => setShowPw(p => !p)}
            required
          />

          {/* Password checklist */}
          {form.password && (
            <div className="bg-slate-50 border border-slate-100 rounded-card px-3 py-2.5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {PW_REQS.map(({ label, test }) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <CheckCircle
                      size={12}
                      className={test(form.password) ? 'text-secondary-500' : 'text-slate-300'}
                    />
                    <span className={`text-xs ${test(form.password) ? 'text-secondary-700' : 'text-slate-400'}`}>
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Input
            label="Confirm Password"
            id="confirmPassword"
            type={showConfirm ? 'text' : 'password'}
            placeholder="Repeat your password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={errors.confirmPassword}
            leftIcon={<Lock size={16} />}
            rightIcon={showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            onRightIconClick={() => setShowConfirm(p => !p)}
            required
          />

          <Button type="submit" fullWidth loading={loading} size="lg" variant="secondary" className="mt-1">
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link to={ROUTES.PATIENT_LOGIN} className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  );
}
