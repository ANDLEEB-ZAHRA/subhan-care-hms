// src/pages/auth/PatientLogin.tsx

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowRight, Info, User, Lock, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { supabase } from '../../services/supabase';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

export default function PatientLogin() {
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [emailError, setEmailError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [loading, setLoading] = useState(false);

    const validate = () => {
        let isValid = true;
        if (!email.trim()) {
            setEmailError('Email address is required');
            isValid = false;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setEmailError('Please enter a valid email address');
            isValid = false;
        } else {
            setEmailError('');
        }

        if (!password) {
            setPasswordError('Password is required');
            isValid = false;
        } else if (password.length < 6) {
            setPasswordError('Password must be at least 6 characters');
            isValid = false;
        } else {
            setPasswordError('');
        }

        return isValid;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            // Check if patient exists with this email and password
            const { data: patient, error } = await supabase
                .from('patients')
                .select('id, full_name, email, mrn, password, is_active')
                .eq('email', email.toLowerCase())
                .maybeSingle();

            if (error) throw error;

            if (!patient) {
                addToast('error', 'No account found with this email. Please sign up first.');
                setLoading(false);
                return;
            }

            if (!patient.is_active) {
                addToast('error', 'Your account has been deactivated. Please contact support.');
                setLoading(false);
                return;
            }

            // Check password
            if (patient.password !== password) {
                addToast('error', 'Invalid password. Please try again.');
                setLoading(false);
                return;
            }

            // Create session
            const sessionToken = `patient_session_${Date.now()}_${Math.random().toString(36).slice(2)}`;

            localStorage.setItem('patient_session', JSON.stringify({
                token: sessionToken,
                patient_id: patient.id,
                email: patient.email,
                name: patient.full_name,
                mrn: patient.mrn,
                expires: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
            }));

            addToast('success', 'Welcome back!');
            navigate('/patient-dashboard');

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Login failed. Please try again.';
            addToast('error', message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <ToastContainer toasts={toasts} onRemove={removeToast} />
            <AuthLayout
                title="Patient Login"
                subtitle="Access your health records, appointments, and prescriptions"
                portalType="patient"
                backLink={{ label: 'Back to Home', to: '/' }}
            >
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                    {/* Features info box */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-card p-3">
                            <User size={16} className="text-blue-600 shrink-0" />
                            <div>
                                <p className="text-xs font-medium text-blue-700">Patient Portal</p>
                                <p className="text-[10px] text-blue-600">View health records</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-card p-3">
                            <Lock size={16} className="text-emerald-600 shrink-0" />
                            <div>
                                <p className="text-xs font-medium text-emerald-700">Secure Access</p>
                                <p className="text-[10px] text-emerald-600">Password protected</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 bg-secondary-50 border border-secondary-200 rounded-card p-3.5">
                        <Info size={16} className="text-secondary-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-secondary-800">Login with Password</p>
                            <p className="text-xs text-secondary-700 mt-0.5 leading-relaxed">
                                Enter your email and password to access your account.
                            </p>
                        </div>
                    </div>

                    <Input
                        label="Email Address"
                        id="email"
                        type="email"
                        placeholder="patient@email.com"
                        value={email}
                        onChange={e => { setEmail(e.target.value); setEmailError(''); }}
                        error={emailError}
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
                        value={password}
                        onChange={e => { setPassword(e.target.value); setPasswordError(''); }}
                        error={passwordError}
                        leftIcon={<Lock size={16} />}
                        rightIcon={
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        }
                        required
                        autoComplete="current-password"
                    />

                    <div className="text-right -mt-3">
                        <Link
                            to="/patient-forgot-password"
                            className="text-xs text-emerald-600 hover:text-emerald-700 transition-colors"
                        >
                            Forgot Password?
                        </Link>
                    </div>

                    <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        variant="secondary"
                        loading={loading}
                        icon={<Lock size={16} />}
                        className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25"
                    >
                        {loading ? 'Logging in...' : 'Sign In'}
                    </Button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-3">
                    <p className="text-sm text-slate-500">
                        Don't have an account?{' '}
                        <Link to="/patient-signup" className="font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
                            Sign Up →
                        </Link>
                    </p>
                    <p className="text-sm text-slate-500">
                        Are you hospital staff?{' '}
                        <Link to="/staff-login" className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
                            Staff portal →
                        </Link>
                    </p>
                    <p className="text-xs text-slate-400">
                        Forgot your email? Contact hospital administration.
                    </p>
                </div>
            </AuthLayout>
        </>
    );
}