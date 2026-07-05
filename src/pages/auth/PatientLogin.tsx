import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, UserPlus } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { signInWithEmail, getUserProfile } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';

interface FormState {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface FormErrors {
  email?: string;
  password?: string;
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Please enter a valid email address';
  }
  if (!form.password) {
    errors.password = 'Password is required';
  } else if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  return errors;
}

export default function PatientLogin() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [form, setForm] = useState<FormState>({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setLoading(true);
    try {
      const { user } = await signInWithEmail(form.email, form.password);

      if (!user) {
        throw new Error('Login failed. Please try again.');
      }

      // Check if email is verified
      if (!user.email_confirmed_at) {
        await supabase.auth.signOut();
        throw new Error('Please verify your email before logging in. Check your inbox for the verification link.');
      }

      // Get profile
      const profile = await getUserProfile(user.id);

      if (profile && profile.role !== 'patient') {
        await supabase.auth.signOut();
        throw new Error('This account is a staff account. Please use the Staff Portal.');
      }

      addToast('success', `Welcome back, ${profile?.full_name ?? 'Patient'}!`);
      setTimeout(() => navigate(ROUTES.DASHBOARD), 800);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed. Check your credentials.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Patient Sign In"
        subtitle="Access your medical records and appointments"
        portalType="patient"
        backLink={{ label: 'Back to Home', to: ROUTES.HOME }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder="patient@email.com"
            value={form.email}
            onChange={handleChange('email')}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
            autoFocus
          />

          <Input
            label="Password"
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            value={form.password}
            onChange={handleChange('password')}
            error={errors.password}
            leftIcon={<Lock size={16} />}
            rightIcon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            onRightIconClick={() => setShowPassword(p => !p)}
            required
            autoComplete="current-password"
          />

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.rememberMe}
                onChange={handleChange('rememberMe')}
                className="w-4 h-4 rounded accent-secondary-500"
              />
              <span className="text-sm text-slate-600">Remember me</span>
            </label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              state={{ portalType: 'patient' }}
              className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" fullWidth loading={loading} size="lg" variant="secondary" className="mt-1">
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        {/* Create Account CTA */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <div className="bg-secondary-50 border border-secondary-200 rounded-card p-4 flex flex-col sm:flex-row items-center gap-3">
            <UserPlus size={20} className="text-secondary-600 shrink-0" />
            <div className="text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-800">New to Subhan Care?</p>
              <p className="text-xs text-slate-500 mt-0.5">Create a patient account — email verification included.</p>
            </div>
            <Link to={ROUTES.PATIENT_SIGNUP} className="shrink-0 sm:ml-auto">
              <Button variant="secondary" size="sm">Create Account</Button>
            </Link>
          </div>
        </div>

        <div className="mt-4 text-center">
          <p className="text-sm text-slate-500">
            Are you hospital staff?{' '}
            <Link to={ROUTES.STAFF_LOGIN} className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Staff portal
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  );
}
