// src/pages/dashboard/ProfilePage.tsx

import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Mail,
  Phone,
  Lock,
  Save,
  Loader2,
  Stethoscope,
  Shield,
  Briefcase,
  Pill,
  Receipt,
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import { getDoctorByProfileId, updateDoctor } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

const ROLE_ICONS: Record<string, typeof User> = {
  admin: Shield,
  doctor: Stethoscope,
  receptionist: Briefcase,
  pharmacist: Pill,
  billing_staff: Receipt,
};

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  pharmacist: 'Pharmacist',
  billing_staff: 'Billing Staff',
};

const INPUT_CLASS = 'w-full rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 px-3 py-2.5 text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500';

export default function ProfilePage() {
  const { toasts, addToast, removeToast } = useToast();
  const { profile, user } = useAuth();
  const userRole = profile?.role ?? 'receptionist';
  const RoleIcon = ROLE_ICONS[userRole] ?? User;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Doctor-specific
  const [doctorData, setDoctorData] = useState<{
    specialization: string;
    qualifications: string;
    licenseNumber: string;
    consultationFee: string;
    isAvailable: boolean;
  } | null>(null);

  // Load profile with error handling
  const loadProfile = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      setFullName(profile?.full_name ?? '');

      if (userRole === 'doctor' && profile?.id) {
        const doc = await getDoctorByProfileId(profile.id);
        if (doc) {
          setDoctorData({
            specialization: doc.specialization || '',
            qualifications: (doc.qualifications || []).join(', '),
            licenseNumber: doc.license_number || '',
            consultationFee: String(doc.consultation_fee || 0),
            isAvailable: doc.is_available ?? true,
          });
        }
      }
    } catch (err: any) {
      const handled = handleApiError(err, 'ProfilePage');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
        addToast('error', 'Failed to load profile.');
      }
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userRole, profile?.id, profile?.full_name, addToast]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // Handle refresh
  const handleRefresh = () => {
    loadProfile(false);
  };

  // Save profile with error handling
  async function handleSaveProfile() {
    if (!profile?.id) { addToast('error', 'Unable to identify user.'); return; }
    setSaving(true);
    setError(null);

    try {
      const { error: updateError } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', profile.id);
      if (updateError) {
        const handled = handleApiError(updateError, 'updateProfile');
        if (!handled) throw updateError;
      }

      if (userRole === 'doctor' && doctorData) {
        const doc = await getDoctorByProfileId(profile.id);
        if (doc) {
          await updateDoctor(doc.id, {
            specialization: doctorData.specialization,
            qualifications: doctorData.qualifications
              ? doctorData.qualifications.split(',').map(q => q.trim()).filter(Boolean)
              : [],
            license_number: doctorData.licenseNumber,
            consultation_fee: parseFloat(doctorData.consultationFee) || 0,
            is_available: doctorData.isAvailable,
          });
        }
      }

      addToast('success', 'Profile updated successfully.');
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSaveProfile');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to update profile.');
        addToast('error', err instanceof Error ? err.message : 'Failed to update profile.');
      }
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  // Change password with error handling
  async function handleChangePassword() {
    setPasswordError('');
    if (newPassword.length < 6) { setPasswordError('Password must be at least 6 characters.'); return; }
    if (newPassword !== confirmPassword) { setPasswordError('Passwords do not match.'); return; }
    setSaving(true);
    setError(null);

    try {
      const { error: passError } = await supabase.auth.updateUser({ password: newPassword });
      if (passError) {
        const handled = handleApiError(passError, 'changePassword');
        if (!handled) throw passError;
      }
      addToast('success', 'Password changed successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const handled = handleApiError(err, 'changePassword');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to change password.');
        addToast('error', err instanceof Error ? err.message : 'Failed to change password.');
      }
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={40} className="animate-spin text-primary-600" />
          <p className="text-sm text-slate-500 font-medium">Loading profile…</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 p-8">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
            Something Went Wrong
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {error}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              icon={<RefreshCw size={16} />}
              onClick={handleRefresh}
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = '/dashboard'}
            >
              Go to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const initials = (fullName || user?.email || 'U')
    .split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Profile</h1>
          <p className="text-sm text-slate-500 mt-1">View and update your personal information.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
          onClick={handleRefresh}
          disabled={refreshing}
        >
          Refresh
        </Button>
      </div>

      {/* Profile header card */}
      <Card padding="lg">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center shrink-0">
            <span className="text-white text-2xl font-bold">{initials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-slate-800 truncate">{fullName || 'Unknown'}</h2>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-semibold rounded-full">
                <RoleIcon size={12} />
                {ROLE_LABELS[userRole] || userRole}
              </span>
              {profile?.staff_id && (
                <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-mono rounded-full">
                  {profile.staff_id}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-secondary-50 text-secondary-700 text-xs font-semibold rounded-full">
                <CheckCircle size={12} />
                Active
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Edit profile */}
      <Card padding="lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-primary-50"><User size={20} className="text-primary-600" /></div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Edit Information</h2>
            <p className="text-sm text-slate-500">Update your personal details.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">Full Name</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" className={INPUT_CLASS} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">Email</label>
            <input type="email" value={user?.email ?? ''} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50`} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">Role</label>
            <input type="text" value={ROLE_LABELS[userRole] || userRole} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50`} />
          </div>
          {profile?.staff_id && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700">Staff ID</label>
              <input type="text" value={profile.staff_id} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50`} />
            </div>
          )}
        </div>

        {/* Doctor-specific fields */}
        {userRole === 'doctor' && doctorData && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-4">
              <Stethoscope size={18} className="text-primary-600" />
              <h3 className="text-sm font-semibold text-slate-700">Doctor Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">Specialization</label>
                <input type="text" value={doctorData.specialization} onChange={e => setDoctorData(p => p ? { ...p, specialization: e.target.value } : p)} placeholder="e.g. Cardiology" className={INPUT_CLASS} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">License Number</label>
                <input type="text" value={doctorData.licenseNumber} onChange={e => setDoctorData(p => p ? { ...p, licenseNumber: e.target.value } : p)} placeholder="e.g. PMC-12345" className={INPUT_CLASS} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">Qualifications</label>
                <input type="text" value={doctorData.qualifications} onChange={e => setDoctorData(p => p ? { ...p, qualifications: e.target.value } : p)} placeholder="MBBS, FCPS" className={INPUT_CLASS} />
                <p className="text-xs text-slate-500">Separate with commas</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-slate-700">Consultation Fee (PKR)</label>
                <input type="number" min={0} value={doctorData.consultationFee} onChange={e => setDoctorData(p => p ? { ...p, consultationFee: e.target.value } : p)} className={INPUT_CLASS} />
              </div>
              <div className="md:col-span-2 flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-sm font-medium text-slate-700">Available for appointments</span>
                  <p className="text-xs text-slate-500 mt-0.5">Toggle to show/hide your availability</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={doctorData.isAvailable}
                  onClick={() => setDoctorData(p => p ? { ...p, isAvailable: !p.isAvailable } : p)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${doctorData.isAvailable ? 'bg-primary-600' : 'bg-slate-300'}`}
                >
                  <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 mt-0.5 ${doctorData.isAvailable ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button variant="primary" icon={<Save size={16} />} loading={saving} onClick={handleSaveProfile}>Save Profile</Button>
        </div>
      </Card>

      {/* Change password */}
      <Card padding="lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-primary-50"><Lock size={20} className="text-primary-600" /></div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Change Password</h2>
            <p className="text-sm text-slate-500">Choose a strong password (min 6 characters).</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">New Password</label>
            <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700">Confirm Password</label>
            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
          </div>
        </div>
        {passwordError && <p className="mt-3 text-xs text-danger-500 font-medium">{passwordError}</p>}
        <div className="mt-6 flex justify-end">
          <Button variant="primary" icon={<Lock size={16} />} loading={saving} onClick={handleChangePassword} disabled={!newPassword || !confirmPassword}>Change Password</Button>
        </div>
      </Card>
    </div>
  );
}