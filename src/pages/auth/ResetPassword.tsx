import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { updatePassword } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

interface FormState {
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  password?: string;
  confirmPassword?: string;
}

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.password) {
    errors.password = 'Password is required';
  } else if (!PASSWORD_REGEX.test(form.password)) {
    errors.password = 'Must be 8+ chars with uppercase, lowercase, number & special char';
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  return errors;
}

const REQUIREMENTS = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter (A-Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter (a-z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number (0-9)', test: (p: string) => /\d/.test(p) },
  { label: 'Special character (!@#$...)', test: (p: string) => /[@$!%*?&]/.test(p) },
];

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toasts, addToast, removeToast } = useToast();
  const portalType = (location.state as { portalType?: string })?.portalType ?? 'staff';

  const [form, setForm] = useState<FormState>({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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
      await updatePassword(form.password);
      navigate(ROUTES.AUTH_SUCCESS, { state: { portalType } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  const backTo = portalType === 'staff' ? ROUTES.STAFF_LOGIN : ROUTES.PATIENT_LOGIN;

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AuthLayout
        title="Set New Password"
        subtitle="Choose a strong password for your account"
        backLink={{ label: 'Back to Login', to: backTo }}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck size={22} className="text-primary-600" />
          </div>

          <Input
            label="New Password"
            id="password"
            type={showPw ? 'text' : 'password'}
            placeholder="Enter new password"
            value={form.password}
            onChange={handleChange('password')}
            error={errors.password}
            leftIcon={<Lock size={16} />}
            rightIcon={showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            onRightIconClick={() => setShowPw(p => !p)}
            required
          />

          <Input
            label="Confirm New Password"
            id="confirmPassword"
            type={showConfirm ? 'text' : 'password'}
            placeholder="Confirm your new password"
            value={form.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={errors.confirmPassword}
            leftIcon={<Lock size={16} />}
            rightIcon={showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            onRightIconClick={() => setShowConfirm(p => !p)}
            required
          />

          {/* Password strength indicators */}
          {form.password && (
            <div className="bg-slate-50 rounded-card p-3 border border-slate-100">
              <p className="text-xs font-medium text-slate-600 mb-2">Password requirements:</p>
              <div className="flex flex-col gap-1.5">
                {REQUIREMENTS.map(({ label, test }) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${test(form.password) ? 'bg-secondary-500' : 'bg-slate-200'}`}>
                      {test(form.password) && (
                        <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                        </svg>
                      )}
                    </div>
                    <span className={`text-xs ${test(form.password) ? 'text-secondary-600' : 'text-slate-400'}`}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading} className="mt-2">
            {loading ? 'Updating password...' : 'Update Password'}
          </Button>
        </form>
      </AuthLayout>
    </>
  );
}
