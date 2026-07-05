import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, CreditCard, ChevronDown, ChevronUp } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES, STAFF_ID_PATTERN, DEMO_STAFF_IDS } from '../../constants';
import { signInWithEmail, getUserProfile } from '../../services/authService';
import { supabase } from '../../services/supabase';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

interface FormState {
  staffId: string;
  email: string;
  password: string;
  rememberMe: boolean;
}

interface FormErrors {
  staffId?: string;
  email?: string;
  password?: string;
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.staffId.trim()) {
    errors.staffId = 'Staff ID is required';
  } else if (!STAFF_ID_PATTERN.test(form.staffId.trim().toUpperCase())) {
    errors.staffId = 'Format: SC-ADM-00001, SC-DOC-00001, SC-RCP-00001, etc.';
  }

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

export default function StaffLogin() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [form, setForm] = useState<FormState>({
    staffId: '',
    email: '',
    password: '',
    rememberMe: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoIds, setShowDemoIds] = useState(false);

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
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const { user } = await signInWithEmail(form.email, form.password);
      if (!user) throw new Error('Login failed. Please try again.');

      // Validate that Staff ID matches stored profile
      const profile = await getUserProfile(user.id);

      if (!profile) {
        await supabase.auth.signOut();
        throw new Error('Staff profile not found. Please register first.');
      }

      if (profile.role === 'patient') {
        await supabase.auth.signOut();
        throw new Error('This account is a patient account. Please use the Patient Portal.');
      }

      const storedStaffId = profile.staff_id?.toUpperCase();
      const enteredStaffId = form.staffId.trim().toUpperCase();

      if (storedStaffId && storedStaffId !== enteredStaffId) {
        await supabase.auth.signOut();
        throw new Error('Staff ID does not match this account. Please check your credentials.');
      }

      addToast('success', `Welcome back, ${profile.full_name ?? 'Staff'}!`);
      setTimeout(() => navigate(ROUTES.DASHBOARD), 800);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Staff Sign In"
        subtitle="Access your Subhan Care staff dashboard"
        portalType="staff"
        backLink={{ label: 'Back to Home', to: ROUTES.HOME }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Staff ID"
            id="staffId"
            placeholder="SC-ADM-00001"
            value={form.staffId}
            onChange={handleChange('staffId')}
            error={errors.staffId}
            leftIcon={<CreditCard size={16} />}
            hint="Format: SC-ADM-00001 / SC-DOC-00001 / SC-RCP-00001"
            required
            autoComplete="off"
          />

          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder="staff@subhancare.pk"
            value={form.email}
            onChange={handleChange('email')}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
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
                className="w-4 h-4 rounded accent-primary-600"
              />
              <span className="text-sm text-slate-600">Remember me</span>
            </label>
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              state={{ portalType: 'staff' }}
              className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" fullWidth loading={loading} size="lg" className="mt-1">
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        {/* Demo IDs collapsible section */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowDemoIds(p => !p)}
            className="w-full flex items-center justify-between text-sm text-slate-500 hover:text-slate-700 transition-colors py-2 border-t border-slate-100 pt-4"
          >
            <span className="font-medium">View Staff ID Formats</span>
            {showDemoIds ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {showDemoIds && (
            <div className="mt-3 bg-slate-50 rounded-card border border-slate-100 p-3">
              <p className="text-xs text-slate-500 mb-2.5">Use these ID formats when registering. ID is provided by your administrator.</p>
              <div className="flex flex-col gap-2">
                {DEMO_STAFF_IDS.map(({ id, role, color }) => (
                  <div key={id} className="flex items-center justify-between">
                    <span className={`text-xs font-mono font-semibold px-2 py-1 rounded ${color}`}>{id}</span>
                    <span className="text-xs text-slate-500">{role}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-2.5 border-t border-slate-200 pt-2">
                Pattern: SC-[ROLE PREFIX]-[5 digits]. Register first if you don't have an account.
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 text-center">
          <p className="text-sm text-slate-500">
            New staff member?{' '}
            <Link to={ROUTES.STAFF_SIGNUP} className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Create account
            </Link>
          </p>
          <p className="text-sm text-slate-500 mt-2">
            Not a staff member?{' '}
            <Link to={ROUTES.PATIENT_LOGIN} className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Patient portal
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  );
}
