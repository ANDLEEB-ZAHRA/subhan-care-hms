// src/pages/auth/PatientSignup.tsx

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Calendar, ArrowRight, Info, Eye, EyeOff, Lock, CheckCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';

export default function PatientSignup() {
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        password: '',
        confirmPassword: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showSuccess, setShowSuccess] = useState(false);
    const [createdMRN, setCreatedMRN] = useState('');

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.full_name.trim()) {
            newErrors.full_name = 'Full name is required';
        } else if (formData.full_name.trim().length < 3) {
            newErrors.full_name = 'Name must be at least 3 characters';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        if (formData.phone && !/^\+?[\d\s-]{10,15}$/.test(formData.phone)) {
            newErrors.phone = 'Invalid phone number';
        }

        if (formData.date_of_birth) {
            const dob = new Date(formData.date_of_birth);
            const today = new Date();
            if (dob > today) {
                newErrors.date_of_birth = 'Date of birth cannot be in the future';
            }
        }

        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        try {
            setLoading(true);

            // Check if patient already exists
            const { data: existingPatient } = await supabase
                .from('patients')
                .select('email')
                .eq('email', formData.email.toLowerCase())
                .maybeSingle();

            if (existingPatient) {
                addToast('error', 'An account with this email already exists. Please login.');
                setLoading(false);
                return;
            }

            // Generate unique MRN
            const mrn = `SC-PAT-${String(Date.now()).slice(-5)}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;

            // Create patient with password
            const { data: patient, error: patientError } = await supabase
                .from('patients')
                .insert([{
                    full_name: formData.full_name.trim(),
                    email: formData.email.trim().toLowerCase(),
                    phone: formData.phone.trim() || null,
                    date_of_birth: formData.date_of_birth || null,
                    password: formData.password,
                    mrn: mrn,
                    is_active: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                }])
                .select()
                .single();

            if (patientError) {
                console.error('Patient creation error:', patientError);
                addToast('error', patientError.message || 'Failed to create account');
                setLoading(false);
                return;
            }

            setCreatedMRN(mrn);
            setShowSuccess(true);
            addToast('success', `Account created successfully! Your MRN is ${mrn}`);

        } catch (err) {
            console.error('Signup error:', err);
            addToast('error', err instanceof Error ? err.message : 'Failed to create account');
        } finally {
            setLoading(false);
        }
    };

    if (showSuccess) {
        return (
            <>
                <ToastContainer toasts={toasts} onRemove={removeToast} />
                <AuthLayout
                    title="Registration Successful! 🎉"
                    subtitle="Your patient account has been created"
                    portalType="patient"
                    backLink={{ label: 'Back to Login', to: '/patient-login' }}
                >
                    <div className="text-center py-4">
                        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle size={40} className="text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Welcome to Subhan Care!</h3>
                        <p className="text-slate-600 text-sm mb-2">
                            Your account has been created successfully.
                        </p>
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6">
                            <p className="text-xs text-slate-500 uppercase tracking-wider">Your Medical Record Number (MRN)</p>
                            <p className="text-xl font-bold text-emerald-700 font-mono">{createdMRN}</p>
                            <p className="text-xs text-slate-400 mt-1">Please save this number for future reference</p>
                        </div>
                        <Link to="/patient-login">
                            <Button fullWidth icon={<ArrowRight size={16} />} className="bg-gradient-to-r from-emerald-600 to-emerald-700">
                                Login Now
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
                title="Patient Registration"
                subtitle="Create your account to access health records"
                portalType="patient"
                backLink={{ label: 'Back to Login', to: '/patient-login' }}
            >
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                    <div className="flex gap-3 bg-secondary-50 border border-secondary-200 rounded-card p-3.5">
                        <Info size={16} className="text-secondary-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-medium text-secondary-800">Free Patient Account</p>
                            <p className="text-xs text-secondary-700 mt-0.5 leading-relaxed">
                                Register to manage your appointments, view prescriptions, and access your health records online.
                            </p>
                        </div>
                    </div>

                    <Input
                        label="Full Name"
                        id="full_name"
                        type="text"
                        placeholder="e.g., Muhammad Ali"
                        value={formData.full_name}
                        onChange={e => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                        error={errors.full_name}
                        leftIcon={<User size={16} />}
                        required
                        autoFocus
                    />

                    <Input
                        label="Email Address"
                        id="email"
                        type="email"
                        placeholder="patient@email.com"
                        value={formData.email}
                        onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        error={errors.email}
                        leftIcon={<Mail size={16} />}
                        required
                        autoComplete="email"
                    />

                    <Input
                        label="Phone Number (Optional)"
                        id="phone"
                        type="tel"
                        placeholder="+92 300 1234567"
                        value={formData.phone}
                        onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        error={errors.phone}
                        leftIcon={<Phone size={16} />}
                    />

                    <Input
                        label="Date of Birth (Optional)"
                        id="date_of_birth"
                        type="date"
                        value={formData.date_of_birth}
                        onChange={e => setFormData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                        error={errors.date_of_birth}
                        leftIcon={<Calendar size={16} />}
                    />

                    <Input
                        label="Password"
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 6 characters"
                        value={formData.password}
                        onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
                        error={errors.password}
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
                    />

                    <Input
                        label="Confirm Password"
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        value={formData.confirmPassword}
                        onChange={e => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        error={errors.confirmPassword}
                        leftIcon={<Lock size={16} />}
                        rightIcon={
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="text-slate-400 hover:text-slate-600 transition-colors"
                            >
                                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        }
                        required
                    />

                    <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        variant="secondary"
                        loading={loading}
                        icon={<ArrowRight size={16} />}
                        className="bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25"
                    >
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </Button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-3">
                    <p className="text-sm text-slate-500">
                        Already have an account?{' '}
                        <Link to="/patient-login" className="font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
                            Sign In →
                        </Link>
                    </p>
                    <p className="text-sm text-slate-500">
                        Are you hospital staff?{' '}
                        <Link to="/staff-login" className="font-medium text-primary-600 hover:text-primary-700 transition-colors">
                            Staff portal →
                        </Link>
                    </p>
                </div>
            </AuthLayout>
        </>
    );
}