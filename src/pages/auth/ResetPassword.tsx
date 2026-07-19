import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants';
import { updatePassword } from '../../services/authService';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';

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

  // Get portal type from location state
  const portalType = (location.state?.portalType as 'staff' | 'patient') || 'staff';
  const email = location.state?.email || '';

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
      if (portalType === 'patient') {
        // Patient: Update password in patients table
        const { error } = await supabase
          .from('patients')
          .update({
            password: form.password, // In production, hash this!
            updated_at: new Date().toISOString()
          })
          .eq('email', email);

        if (error) throw error;
        addToast('success', 'Password updated successfully!');
        navigate('/patient-login');
      } else {
        // Staff: Update password using Supabase Auth
        await updatePassword(form.password);
        navigate(ROUTES.AUTH_SUCCESS);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password.';
      addToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  // Determine back route based on portal type
  const getBackRoute = () => {
    return portalType === 'patient' ? '/patient-login' : ROUTES.STAFF_LOGIN;
  };

  // Determine title based on portal type
  const getTitle = () => {
    return portalType === 'patient' ? 'Set New Password' : 'Set New Password';
  };

  const getSubtitle = () => {
    return portalType === 'patient'
      ? 'Choose a strong password for your patient account'
      : 'Choose a strong password for your account';
  };

  const getBackLabel = () => {
    return portalType === 'patient' ? 'Back to Patient Login' : 'Back to Login';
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
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {/* Portal indicator */}
          <div className={`flex items-center gap-2 rounded-full px-4 py-2 mx-auto ${portalType === 'patient'
              ? 'bg-emerald-50 border border-emerald-100'
              : 'bg-primary-50 border border-primary-100'
            }`}>
            {portalType === 'patient' ? (
              <User size={14} className="text-emerald-600 shrink-0" />
            ) : (
              <Lock size={14} className="text-primary-600 shrink-0" />
            )}
            <span className={`text-sm font-medium ${portalType === 'patient' ? 'text-emerald-800' : 'text-primary-800'
              }`}>
              {portalType === 'patient' ? 'Patient Portal' : 'Staff Portal'}
            </span>
          </div>

          <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${portalType === 'patient' ? 'bg-emerald-50' : 'bg-primary-50'
            }`}>
            <ShieldCheck size={22} className={`${portalType === 'patient' ? 'text-emerald-600' : 'text-primary-600'
              }`} />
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
            className={portalType === 'patient' ? 'focus:ring-emerald-200 focus:border-emerald-500' : ''}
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
            className={portalType === 'patient' ? 'focus:ring-emerald-200 focus:border-emerald-500' : ''}
          />

          {/* Password strength indicators */}
          {form.password && (
            <div className={`${portalType === 'patient' ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'
              } rounded-card p-3 border`}>
              <p className={`text-xs font-medium ${portalType === 'patient' ? 'text-emerald-700' : 'text-slate-600'
                } mb-2`}>Password requirements:</p>
              <div className="flex flex-col gap-1.5">
                {REQUIREMENTS.map(({ label, test }) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${test(form.password) ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}>
                      {test(form.password) && (
                        <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                        </svg>
                      )}
                    </div>
                    <span className={`text-xs ${test(form.password) ? 'text-emerald-700' : 'text-slate-400'}`}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            className={`mt-2 ${portalType === 'patient' ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25' : ''}`}
            variant={portalType === 'patient' ? 'secondary' : 'primary'}
          >
            {loading ? 'Updating password...' : 'Update Password'}
          </Button>
        </form>
      </AuthLayout>
    </>
  );
}