import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, CreditCard, User, CheckCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES, STAFF_ID_PATTERN, STAFF_ID_PREFIXES, DEMO_STAFF_IDS } from '../../constants';
import { signUpWithEmail } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import type { UserRole } from '../../types';

interface FormState {
  staffId: string;
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  staffId?: string;
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

function getRoleFromStaffId(staffId: string): UserRole | null {
  const upper = staffId.trim().toUpperCase();
  const prefix = Object.keys(STAFF_ID_PREFIXES).find(p => upper.startsWith(p));
  return prefix ? (STAFF_ID_PREFIXES[prefix] as UserRole) : null;
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.staffId.trim()) {
    errors.staffId = 'Staff ID is required';
  } else if (!STAFF_ID_PATTERN.test(form.staffId.trim().toUpperCase())) {
    errors.staffId = 'Invalid format. Example: SC-DOC-00001 or SC-ADM-00001';
  }

  if (!form.fullName.trim()) {
    errors.fullName = 'Full name is required';
  } else if (form.fullName.trim().length < 3) {
    errors.fullName = 'Please enter your full name';
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (!form.password) {
    errors.password = 'Password is required';
  } else if (!PASSWORD_REGEX.test(form.password)) {
    errors.password = 'Min 8 chars with uppercase, lowercase, number & special char';
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export default function StaffSignup() {
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const [form, setForm] = useState<FormState>({
    staffId: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);

  const detectedRole = getRoleFromStaffId(form.staffId);

  const handleChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const role = getRoleFromStaffId(form.staffId);
    if (!role) {
      setErrors(prev => ({ ...prev, staffId: 'Could not determine role from Staff ID' }));
      return;
    }

    setLoading(true);
    try {
      await signUpWithEmail(
        form.email,
        form.password,
        form.fullName,
        role,
        form.staffId.trim().toUpperCase()
      );
      setSuccess(true);
      addToast('success', 'Account created! You can now sign in.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <AuthLayout
          title="Account Created!"
          subtitle="Your staff account is ready. Sign in to continue."
          portalType="staff"
          backLink={{ label: 'Back to Login', to: ROUTES.STAFF_LOGIN }}
        >
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-secondary-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-secondary-500" />
            </div>
            <p className="text-slate-600 text-sm mb-1">
              Account created for <strong className="text-slate-800">{form.email}</strong>
            </p>
            <p className="text-slate-500 text-xs mb-6">Staff ID: <span className="font-mono font-semibold">{form.staffId.toUpperCase()}</span></p>
            <Button fullWidth onClick={() => navigate(ROUTES.STAFF_LOGIN)}>
              Go to Sign In
            </Button>
          </div>
        </AuthLayout>
      </>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Create Staff Account"
        subtitle="Register your Subhan Care staff credentials"
        portalType="staff"
        backLink={{ label: 'Already have an account? Sign in', to: ROUTES.STAFF_LOGIN }}
      >
        {/* Staff ID Reference */}
        <div className="mb-5 bg-primary-50 border border-primary-100 rounded-card p-3">
          <p className="text-xs font-semibold text-primary-700 mb-2">Staff ID Format Reference</p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_STAFF_IDS.map(({ id, role, color }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setForm(prev => ({ ...prev, staffId: id }));
                  setErrors(prev => ({ ...prev, staffId: undefined }));
                }}
                className={`text-xs font-mono font-semibold px-2 py-1 rounded cursor-pointer hover:opacity-80 transition-opacity ${color}`}
                title={`Click to use: ${role}`}
              >
                {id}
              </button>
            ))}
          </div>
          <p className="text-xs text-primary-600 mt-1.5">Click an ID to autofill, or enter your assigned ID.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {/* Staff ID + detected role */}
          <div>
            <Input
              label="Staff ID"
              id="staffId"
              placeholder="SC-DOC-00001"
              value={form.staffId}
              onChange={handleChange('staffId')}
              error={errors.staffId}
              leftIcon={<CreditCard size={16} />}
              required
              autoComplete="off"
            />
            {detectedRole && !errors.staffId && (
              <div className="mt-1.5 flex items-center gap-1.5">
                <CheckCircle size={13} className="text-secondary-500" />
                <span className="text-xs text-secondary-600 font-medium">
                  Role detected: {detectedRole.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </span>
              </div>
            )}
          </div>

          <Input
            label="Full Name"
            id="fullName"
            placeholder="Dr. Ahmed Khan"
            value={form.fullName}
            onChange={handleChange('fullName')}
            error={errors.fullName}
            leftIcon={<User size={16} />}
            required
          />

          <Input
            label="Email Address"
            id="email"
            type="email"
            placeholder="ahmed@subhancare.pk"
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

          <Button type="submit" fullWidth loading={loading} size="lg" className="mt-1">
            {loading ? 'Creating account...' : 'Create Staff Account'}
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link to={ROUTES.STAFF_LOGIN} className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </AuthLayout>
    </>
  );
}
