// src/pages/dashboard/SettingsPage.tsx

import { useState, useEffect, useCallback } from 'react';
import {
  Settings as SettingsIcon,
  User,
  Sliders,
  Bell,
  Palette,
  Save,
  Building2,
  Lock,
  Check,
  Sun,
  Moon,
  Monitor,
  Loader2,
  Stethoscope,
  Type,
  Calendar,
  Users,
  CreditCard,
  FlaskRound as Flask,
  BarChart3,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import {
  getHospitalSettings,
  updateHospitalSettings,
  createNotification,
  getDoctorByProfileId,
  updateDoctor,
  getNotificationPreferences,
  updateNotificationPreferences,
  getNotificationPreferencesFromLocal,
  saveNotificationPreferencesToLocal,
} from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import type { HospitalSettings } from '../../types';

type TabId = 'hospital' | 'profile' | 'preferences' | 'notifications' | 'appearance';

interface TabConfig {
  id: TabId;
  label: string;
  icon: typeof SettingsIcon;
  roles: string[];
}

const ALL_ROLES = ['admin', 'doctor', 'receptionist', 'pharmacist', 'billing_staff'];

const TABS: TabConfig[] = [
  { id: 'hospital', label: 'Hospital', icon: Building2, roles: ['admin'] },
  { id: 'profile', label: 'Profile', icon: User, roles: ALL_ROLES },
  { id: 'preferences', label: 'System', icon: Sliders, roles: ['admin'] },
  { id: 'notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'doctor', 'receptionist', 'pharmacist', 'billing_staff'] },
  { id: 'appearance', label: 'Appearance', icon: Palette, roles: ALL_ROLES },
];

const CURRENCIES = [
  { value: 'PKR', label: 'PKR' },
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'GBP', label: 'GBP' },
  { value: 'INR', label: 'INR' },
  { value: 'AED', label: 'AED' },
];

const TIMEZONES = [
  { value: 'Asia/Karachi', label: 'PKT' },
  { value: 'Asia/Dubai', label: 'GST' },
  { value: 'Asia/Kolkata', label: 'IST' },
  { value: 'America/New_York', label: 'EST' },
  { value: 'Europe/London', label: 'GMT' },
  { value: 'UTC', label: 'UTC' },
];

const SLOT_DURATIONS = [10, 15, 20, 30, 45, 60];

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const PRIMARY_COLORS = [
  { value: 'blue', label: 'Blue', color: '#2563eb' },
  { value: 'green', label: 'Green', color: '#16a34a' },
  { value: 'teal', label: 'Teal', color: '#0d9488' },
  { value: 'orange', label: 'Orange', color: '#ea580c' },
  { value: 'rose', label: 'Rose', color: '#e11d48' },
];

const FONT_SIZES = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

interface NotificationOption {
  id: 'new_appointments' | 'patient_admissions' | 'payment_received' | 'lab_results' | 'weekly_summary';
  label: string;
  description: string;
  icon: typeof Bell;
  roles: string[];
}

interface NotificationPreferences {
  new_appointments: boolean;
  patient_admissions: boolean;
  payment_received: boolean;
  lab_results: boolean;
  weekly_summary: boolean;
}

const NOTIFICATION_OPTIONS: NotificationOption[] = [
  {
    id: 'new_appointments',
    label: 'New Appointments',
    description: 'Get notified when a new appointment is booked',
    icon: Calendar,
    roles: ['admin', 'doctor', 'receptionist'],
  },
  {
    id: 'patient_admissions',
    label: 'Patient Admissions',
    description: 'Alerts for new patient admissions',
    icon: Users,
    roles: ['admin', 'receptionist'],
  },
  {
    id: 'payment_received',
    label: 'Payment Received',
    description: 'Notifications for completed payments',
    icon: CreditCard,
    roles: ['admin', 'billing_staff'],
  },
  {
    id: 'lab_results',
    label: 'Lab Results Ready',
    description: 'Alerts when lab results are available',
    icon: Flask,
    roles: ['admin', 'doctor'],
  },
  {
    id: 'weekly_summary',
    label: 'Weekly Summary',
    description: 'Digest of hospital activity every Monday',
    icon: BarChart3,
    roles: ['admin'],
  },
];

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  new_appointments: true,
  patient_admissions: true,
  payment_received: true,
  lab_results: true,
  weekly_summary: true,
};

const DEFAULT_SETTINGS: HospitalSettings = {
  id: 1,
  hospital_name: '',
  hospital_tagline: '',
  hospital_address: null,
  hospital_phone: null,
  hospital_email: null,
  hospital_website: null,
  logo_url: null,
  currency: 'PKR',
  timezone: 'Asia/Karachi',
  appointment_slot_duration: 30,
  low_stock_threshold: 10,
  expiry_alert_days: 30,
  enable_email_notifications: true,
  enable_sms_notifications: false,
  theme: 'light',
  updated_at: '',
  updated_by: null,
};

// ---- Theme application ----
function applyTheme(theme: string) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');

  if (theme === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
  } else if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.add(prefersDark ? 'dark' : 'light');
    root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    root.classList.add('light');
    root.setAttribute('data-theme', 'light');
  }

  window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
}

function applyPrimaryColor(color: string) {
  const root = document.documentElement;
  const colorMap: Record<string, string> = {
    blue: '#2563eb',
    green: '#16a34a',
    teal: '#0d9488',
    orange: '#ea580c',
    rose: '#e11d48',
  };

  const hexColor = colorMap[color] || '#2563eb';

  root.style.setProperty('--primary-color', hexColor);
  root.style.setProperty('--primary-50', `${hexColor}14`);
  root.style.setProperty('--primary-100', `${hexColor}33`);
  root.style.setProperty('--primary-200', `${hexColor}66`);
  root.style.setProperty('--primary-300', `${hexColor}99`);
  root.style.setProperty('--primary-400', `${hexColor}bb`);
  root.style.setProperty('--primary-500', hexColor);
  root.style.setProperty('--primary-600', `${hexColor}cc`);
  root.style.setProperty('--primary-700', `${hexColor}99`);

  root.setAttribute('data-primary', color);

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', hexColor);
  }
}

function applyFontSize(size: string) {
  const root = document.documentElement;
  const sizeMap: Record<string, string> = {
    small: '14px',
    medium: '16px',
    large: '18px',
  };
  root.style.fontSize = sizeMap[size] || '16px';
  root.setAttribute('data-font-size', size);
}

function applyCompactMode(compact: boolean) {
  const root = document.documentElement;
  if (compact) {
    root.classList.add('compact');
    root.setAttribute('data-compact', 'true');
  } else {
    root.classList.remove('compact');
    root.setAttribute('data-compact', 'false');
  }
}

function getUserSettingsKey(userId: string | undefined, key: string) {
  return `hms_${userId ?? 'anon'}_${key}`;
}

function getLocalSetting(userId: string | undefined, key: string, fallback: string) {
  return localStorage.getItem(getUserSettingsKey(userId, key)) ?? fallback;
}

function setLocalSetting(userId: string | undefined, key: string, value: string) {
  localStorage.setItem(getUserSettingsKey(userId, key), value);
}

// ---- Toggle Component ----
function Toggle({ checked, onChange, label, description, disabled = false }: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between py-1.5 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <div className="flex flex-col pr-2 min-w-0 flex-1">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{label}</span>
        {description && <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-700 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${checked ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
          } ${disabled ? 'pointer-events-none' : ''}`}
      >
        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 mt-0.75 ${checked ? 'translate-x-5' : 'translate-x-0.5'
          }`} />
      </button>
    </div>
  );
}

// ---- Notification Item Component ----
function NotificationItem({
  label,
  description,
  icon: Icon,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description: string;
  icon: typeof Bell;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="flex items-start gap-2 min-w-0 flex-1">
        <div className="p-1 rounded-card bg-primary-50 dark:bg-primary-900/20 mt-0.5 shrink-0">
          <Icon size={12} className="text-primary-600 dark:text-primary-400" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300 block truncate">{label}</span>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{description}</p>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} label="" disabled={disabled} />
    </div>
  );
}

function Field({ label, htmlFor, children, hint }: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      {children}
      {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

const INPUT_CLASS = 'w-full rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 px-2.5 py-1.5 text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-700 focus:border-primary-500 dark:focus:border-primary-500';

export default function SettingsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const { profile, user } = useAuth();
  const userRole = profile?.role ?? 'receptionist';

  const availableTabs = TABS.filter(t => t.roles.includes(userRole));
  const [activeTab, setActiveTab] = useState<TabId>(availableTabs[0]?.id ?? 'profile');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  const [settings, setSettings] = useState<HospitalSettings>(DEFAULT_SETTINGS);

  const [fullName, setFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [doctorProfile, setDoctorProfile] = useState<{
    specialization: string;
    qualifications: string;
    licenseNumber: string;
    consultationFee: string;
    isAvailable: boolean;
  } | null>(null);

  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const [theme, setTheme] = useState(() => getLocalSetting(user?.id, 'theme', 'light'));
  const [primaryColor, setPrimaryColor] = useState(() => getLocalSetting(user?.id, 'primaryColor', 'blue'));
  const [fontSize, setFontSize] = useState(() => getLocalSetting(user?.id, 'fontSize', 'medium'));
  const [compactMode, setCompactMode] = useState(() => getLocalSetting(user?.id, 'compactMode', 'false') === 'true');

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyPrimaryColor(primaryColor);
  }, [primaryColor]);

  useEffect(() => {
    applyFontSize(fontSize);
  }, [fontSize]);

  useEffect(() => {
    applyCompactMode(compactMode);
  }, [compactMode]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const loadNotificationPreferences = useCallback(async () => {
    if (!user?.id) return;
    setNotificationLoading(true);
    try {
      const prefs = await getNotificationPreferences(user.id);
      if (prefs) {
        setNotificationPrefs(prefs);
        saveNotificationPreferencesToLocal(user.id, prefs);
      } else {
        const localPrefs = getNotificationPreferencesFromLocal(user.id);
        setNotificationPrefs(localPrefs);
      }
    } catch (err: any) {
      console.error('Error loading notification preferences:', err);
      const handled = handleApiError(err, 'loadNotificationPreferences');
      if (!handled && user?.id) {
        const localPrefs = getNotificationPreferencesFromLocal(user.id);
        setNotificationPrefs(localPrefs);
      }
    } finally {
      setNotificationLoading(false);
    }
  }, [user?.id]);

  const loadSettings = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      if (userRole === 'admin') {
        const data = await getHospitalSettings();
        if (data) setSettings(data);
      }
      setFullName(profile?.full_name ?? '');

      if (userRole === 'doctor' && profile?.id) {
        const doc = await getDoctorByProfileId(profile.id);
        if (doc) {
          setDoctorProfile({
            specialization: doc.specialization || '',
            qualifications: (doc.qualifications || []).join(', '),
            licenseNumber: doc.license_number || '',
            consultationFee: String(doc.consultation_fee || 0),
            isAvailable: doc.is_available ?? true,
          });
        }
      }

      await loadNotificationPreferences();
    } catch (err: any) {
      console.error('Error loading settings:', err);
      const handled = handleApiError(err, 'SettingsPage');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load settings');
        addToast('error', 'Failed to load settings.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userRole, profile?.id, profile?.full_name, addToast, loadNotificationPreferences]);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  const handleRefresh = () => {
    loadSettings(false);
  };

  async function handleSaveHospital() {
    setSaving(s => ({ ...s, hospital: true }));
    setError(null);
    try {
      const updated = await updateHospitalSettings({
        hospital_name: settings.hospital_name,
        hospital_tagline: settings.hospital_tagline,
        hospital_address: settings.hospital_address,
        hospital_phone: settings.hospital_phone,
        hospital_email: settings.hospital_email,
        hospital_website: settings.hospital_website,
        logo_url: settings.logo_url,
      });
      setSettings(updated);
      addToast('success', 'Hospital information saved.');
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSaveHospital');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to save hospital information');
        addToast('error', 'Failed to save hospital information.');
      }
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, hospital: false }));
    }
  }

  async function handleSaveProfile() {
    if (!profile?.id) { addToast('error', 'Unable to identify user.'); return; }
    setSaving(s => ({ ...s, profile: true }));
    setError(null);
    try {
      const { error: updateError } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', profile.id);
      if (updateError) {
        const handled = handleApiError(updateError, 'updateProfile');
        if (!handled) throw updateError;
      }

      if (userRole === 'doctor' && doctorProfile) {
        const doc = await getDoctorByProfileId(profile.id);
        if (doc) {
          await updateDoctor(doc.id, {
            specialization: doctorProfile.specialization,
            qualifications: doctorProfile.qualifications
              ? doctorProfile.qualifications.split(',').map(q => q.trim()).filter(Boolean)
              : [],
            license_number: doctorProfile.licenseNumber,
            consultation_fee: parseFloat(doctorProfile.consultationFee) || 0,
            is_available: doctorProfile.isAvailable,
          });
        }
      }

      addToast('success', 'Profile updated successfully.');
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSaveProfile');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to update profile');
        addToast('error', err instanceof Error ? err.message : 'Failed to update profile.');
      }
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, profile: false }));
    }
  }

  async function handleChangePassword() {
    setPasswordError('');
    if (newPassword.length < 6) { setPasswordError('Password must be at least 6 characters.'); return; }
    if (newPassword !== confirmPassword) { setPasswordError('Passwords do not match.'); return; }
    setSaving(s => ({ ...s, password: true }));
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
        setError(err instanceof Error ? err.message : 'Failed to change password');
        addToast('error', err instanceof Error ? err.message : 'Failed to change password.');
      }
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, password: false }));
    }
  }

  async function handleSavePreferences() {
    setSaving(s => ({ ...s, preferences: true }));
    setError(null);
    try {
      const updated = await updateHospitalSettings({
        currency: settings.currency,
        timezone: settings.timezone,
        appointment_slot_duration: settings.appointment_slot_duration,
        low_stock_threshold: settings.low_stock_threshold,
        expiry_alert_days: settings.expiry_alert_days,
      });
      setSettings(updated);
      addToast('success', 'Preferences saved.');
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSavePreferences');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to save preferences');
        addToast('error', 'Failed to save preferences.');
      }
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, preferences: false }));
    }
  }

  async function handleSaveNotifications() {
    if (!user?.id) {
      addToast('error', 'Unable to identify user.');
      return;
    }
    setSaving(s => ({ ...s, notifications: true }));
    setError(null);
    try {
      await updateNotificationPreferences(user.id, notificationPrefs);
      saveNotificationPreferencesToLocal(user.id, notificationPrefs);

      if (userRole === 'admin') {
        await updateHospitalSettings({
          enable_email_notifications: settings.enable_email_notifications,
          enable_sms_notifications: settings.enable_sms_notifications,
        });
      }

      await createNotification({
        title: 'Notification Settings Updated',
        message: 'Your notification preferences have been updated.',
        type: 'system',
        user_id: profile?.id ?? null,
        target_role: userRole,
        related_id: user.id,
        related_type: 'user_preferences',
      });

      addToast('success', 'Notification settings saved.');
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSaveNotifications');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to save notification settings');
        addToast('error', 'Failed to save notification settings.');
      }
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, notifications: false }));
    }
  }

  function handleSaveAppearance() {
    setLocalSetting(user?.id, 'theme', theme);
    setLocalSetting(user?.id, 'primaryColor', primaryColor);
    setLocalSetting(user?.id, 'fontSize', fontSize);
    setLocalSetting(user?.id, 'compactMode', String(compactMode));

    applyTheme(theme);
    applyPrimaryColor(primaryColor);
    applyFontSize(fontSize);
    applyCompactMode(compactMode);

    addToast('success', 'Appearance settings applied.');
  }

  function updateNotificationPreference(key: keyof NotificationPreferences, value: boolean) {
    setNotificationPrefs(prev => ({
      ...prev,
      [key]: value,
    }));
  }

  const getThemeIcon = (themeValue: string) => {
    const found = THEMES.find(t => t.value === themeValue);
    return found ? found.icon : Sun;
  };
  const ThemeIcon = getThemeIcon(theme);

  const availableNotifications = NOTIFICATION_OPTIONS.filter(opt =>
    opt.roles.includes(userRole)
  );

  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={40} className="animate-spin text-primary-600 dark:text-primary-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Loading settings…</p>
        </div>
      </div>
    );
  }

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
            <Button variant="primary" icon={<RefreshCw size={16} />} onClick={handleRefresh}>
              Try Again
            </Button>
            <Button variant="outline" onClick={() => window.location.href = '/dashboard'}>
              Go to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="space-y-4 px-2 sm:px-0 max-w-full overflow-hidden">
        <div className="flex items-start justify-between flex-wrap gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 truncate">Settings</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 truncate">
              {userRole === 'admin'
                ? 'Manage hospital information, system preferences, and your profile.'
                : 'Manage your profile and personal preferences.'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing}
            className="shrink-0"
          >
            Refresh
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 max-w-full overflow-hidden">
          {/* Tab navigation - Horizontal scroll on mobile */}
          <div className="lg:w-40 xl:w-44 shrink-0 overflow-x-auto lg:overflow-visible">
            <Card padding="sm" className="lg:sticky lg:top-6">
              <nav className="flex lg:flex-col gap-0.5 pb-1 lg:pb-0 min-w-max">
                {availableTabs.map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 whitespace-nowrap ${isActive
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                    >
                      <Icon size={13} className={isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500'} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </Card>
          </div>

          <div className="flex-1 min-w-0 max-w-full overflow-hidden">
            {/* Hospital Information */}
            {activeTab === 'hospital' && userRole === 'admin' && (
              <Card padding="lg" className="overflow-hidden max-w-full">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">Hospital</h2>
                </div>
                <div className="space-y-2">
                  <Field label="Hospital Name" htmlFor="hospital_name">
                    <input id="hospital_name" type="text" value={settings.hospital_name} onChange={e => setSettings(s => ({ ...s, hospital_name: e.target.value }))} placeholder="Subhan Care Hospital" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Tagline" htmlFor="hospital_tagline">
                    <input id="hospital_tagline" type="text" value={settings.hospital_tagline} onChange={e => setSettings(s => ({ ...s, hospital_tagline: e.target.value }))} placeholder="Advanced Hospital Management" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Address" htmlFor="hospital_address">
                    <input id="hospital_address" type="text" value={settings.hospital_address ?? ''} onChange={e => setSettings(s => ({ ...s, hospital_address: e.target.value }))} placeholder="Street, City, Province" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Phone" htmlFor="hospital_phone">
                    <input id="hospital_phone" type="tel" value={settings.hospital_phone ?? ''} onChange={e => setSettings(s => ({ ...s, hospital_phone: e.target.value }))} placeholder="+92 21 1234 5678" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Email" htmlFor="hospital_email">
                    <input id="hospital_email" type="email" value={settings.hospital_email ?? ''} onChange={e => setSettings(s => ({ ...s, hospital_email: e.target.value }))} placeholder="info@hospital.com" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Website" htmlFor="hospital_website">
                    <input id="hospital_website" type="url" value={settings.hospital_website ?? ''} onChange={e => setSettings(s => ({ ...s, hospital_website: e.target.value }))} placeholder="https://www.hospital.com" className={INPUT_CLASS} />
                  </Field>
                  <Field label="Logo URL" htmlFor="logo_url">
                    <input id="logo_url" type="url" value={settings.logo_url ?? ''} onChange={e => setSettings(s => ({ ...s, logo_url: e.target.value }))} placeholder="https://example.com/logo.png" className={INPUT_CLASS} />
                  </Field>
                </div>
                {settings.logo_url && (
                  <div className="mt-2 flex items-center gap-2 p-1.5 rounded-card bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                    <img src={settings.logo_url} alt="Logo preview" className="h-7 w-7 rounded-card object-cover border border-slate-200 dark:border-slate-600" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    <span className="text-xs text-slate-500 dark:text-slate-400">Logo preview</span>
                  </div>
                )}
                <div className="mt-3 flex justify-end">
                  <Button variant="primary" icon={<Save size={14} />} loading={saving.hospital} onClick={handleSaveHospital}>Save</Button>
                </div>
              </Card>
            )}

            {/* Profile */}
            {activeTab === 'profile' && (
              <div className="space-y-3 max-w-full overflow-hidden">
                <Card padding="lg" className="overflow-hidden max-w-full">
                  <div className="flex items-center gap-2 mb-3">
                    <User size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                    <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">Profile</h2>
                  </div>
                  <div className="space-y-2">
                    <Field label="Full Name" htmlFor="full_name">
                      <input id="full_name" type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" className={INPUT_CLASS} />
                    </Field>
                    <Field label="Email" htmlFor="profile_email">
                      <input id="profile_email" type="email" value={user?.email ?? ''} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900`} />
                    </Field>
                    <Field label="Role" htmlFor="profile_role">
                      <input id="profile_role" type="text" value={userRole.charAt(0).toUpperCase() + userRole.slice(1).replace('_', ' ')} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900`} />
                    </Field>
                    {profile?.staff_id && (
                      <Field label="Staff ID" htmlFor="profile_staff_id">
                        <input id="profile_staff_id" type="text" value={profile.staff_id} disabled className={`${INPUT_CLASS} opacity-60 cursor-not-allowed bg-slate-50 dark:bg-slate-900`} />
                      </Field>
                    )}
                  </div>

                  {userRole === 'doctor' && doctorProfile && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                      <div className="flex items-center gap-2 mb-2">
                        <Stethoscope size={14} className="text-primary-600 dark:text-primary-400 shrink-0" />
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate">Doctor Info</h3>
                      </div>
                      <div className="space-y-2">
                        <Field label="Specialization" htmlFor="specialization">
                          <input id="specialization" type="text" value={doctorProfile.specialization} onChange={e => setDoctorProfile(p => p ? { ...p, specialization: e.target.value } : p)} placeholder="e.g. Cardiology" className={INPUT_CLASS} />
                        </Field>
                        <Field label="License Number" htmlFor="license_number">
                          <input id="license_number" type="text" value={doctorProfile.licenseNumber} onChange={e => setDoctorProfile(p => p ? { ...p, licenseNumber: e.target.value } : p)} placeholder="e.g. PMC-12345" className={INPUT_CLASS} />
                        </Field>
                        <Field label="Qualifications" htmlFor="qualifications">
                          <input id="qualifications" type="text" value={doctorProfile.qualifications} onChange={e => setDoctorProfile(p => p ? { ...p, qualifications: e.target.value } : p)} placeholder="MBBS, FCPS" className={INPUT_CLASS} />
                        </Field>
                        <Field label="Consultation Fee (PKR)" htmlFor="consultation_fee">
                          <input id="consultation_fee" type="number" min={0} value={doctorProfile.consultationFee} onChange={e => setDoctorProfile(p => p ? { ...p, consultationFee: e.target.value } : p)} className={INPUT_CLASS} />
                        </Field>
                        <Toggle label="Available for appointments" checked={doctorProfile.isAvailable} onChange={val => setDoctorProfile(p => p ? { ...p, isAvailable: val } : p)} />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex justify-end">
                    <Button variant="primary" icon={<Save size={14} />} loading={saving.profile} onClick={handleSaveProfile}>Save</Button>
                  </div>
                </Card>

                <Card padding="lg" className="overflow-hidden max-w-full">
                  <div className="flex items-center gap-2 mb-3">
                    <Lock size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                    <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">Password</h2>
                  </div>
                  <div className="space-y-2">
                    <Field label="New Password" htmlFor="new_password">
                      <input id="new_password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
                    </Field>
                    <Field label="Confirm Password" htmlFor="confirm_password">
                      <input id="confirm_password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
                    </Field>
                  </div>
                  {passwordError && <p className="text-xs text-red-500 dark:text-red-400 font-medium">{passwordError}</p>}
                  <div className="mt-3 flex justify-end">
                    <Button variant="primary" icon={<Lock size={14} />} loading={saving.password} onClick={handleChangePassword} disabled={!newPassword || !confirmPassword}>Change</Button>
                  </div>
                </Card>
              </div>
            )}

            {/* System Preferences */}
            {activeTab === 'preferences' && userRole === 'admin' && (
              <Card padding="lg" className="overflow-hidden max-w-full">
                <div className="flex items-center gap-2 mb-3">
                  <Sliders size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">System</h2>
                </div>
                <div className="space-y-2">
                  <Field label="Currency" htmlFor="currency">
                    <select id="currency" value={settings.currency} onChange={e => setSettings(s => ({ ...s, currency: e.target.value }))} className={INPUT_CLASS}>
                      {CURRENCIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Timezone" htmlFor="timezone">
                    <select id="timezone" value={settings.timezone} onChange={e => setSettings(s => ({ ...s, timezone: e.target.value }))} className={INPUT_CLASS}>
                      {TIMEZONES.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Slot Duration" htmlFor="slot_duration">
                    <select id="slot_duration" value={settings.appointment_slot_duration} onChange={e => setSettings(s => ({ ...s, appointment_slot_duration: Number(e.target.value) }))} className={INPUT_CLASS}>
                      {SLOT_DURATIONS.map(d => <option key={d} value={d}>{d} min</option>)}
                    </select>
                  </Field>
                  <Field label="Low Stock Threshold" htmlFor="low_stock">
                    <input id="low_stock" type="number" min={0} value={settings.low_stock_threshold} onChange={e => setSettings(s => ({ ...s, low_stock_threshold: Number(e.target.value) }))} className={INPUT_CLASS} />
                  </Field>
                  <Field label="Expiry Alert Days" htmlFor="expiry_days">
                    <input id="expiry_days" type="number" min={0} value={settings.expiry_alert_days} onChange={e => setSettings(s => ({ ...s, expiry_alert_days: Number(e.target.value) }))} className={INPUT_CLASS} />
                  </Field>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button variant="primary" icon={<Save size={14} />} loading={saving.preferences} onClick={handleSavePreferences}>Save</Button>
                </div>
              </Card>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <Card padding="lg" className="overflow-hidden max-w-full">
                <div className="flex items-center gap-2 mb-3">
                  <Bell size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">Notifications</h2>
                </div>

                {userRole === 'admin' && (
                  <div className="mb-3 pb-3 border-b border-slate-100 dark:border-slate-700">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Delivery Channels</h3>
                    <Toggle
                      label="Email Notifications"
                      description="Receive notifications via email."
                      checked={settings.enable_email_notifications}
                      onChange={val => setSettings(s => ({ ...s, enable_email_notifications: val }))}
                    />
                    <Toggle
                      label="SMS Notifications"
                      description="Receive notifications via SMS."
                      checked={settings.enable_sms_notifications}
                      onChange={val => setSettings(s => ({ ...s, enable_sms_notifications: val }))}
                    />
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Events</h3>
                  {userRole !== 'admin' && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Managed by your administrator</p>
                  )}

                  {notificationLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 size={20} className="animate-spin text-primary-600 dark:text-primary-400" />
                      <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">Loading...</span>
                    </div>
                  ) : availableNotifications.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                      No notification options available for your role.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                      {availableNotifications.map(opt => {
                        const isChecked = notificationPrefs[opt.id] ?? true;
                        const isDisabled = userRole !== 'admin';
                        return (
                          <NotificationItem
                            key={opt.id}
                            label={opt.label}
                            description={opt.description}
                            icon={opt.icon}
                            checked={isChecked}
                            onChange={(val) => updateNotificationPreference(opt.id, val)}
                            disabled={isDisabled}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex justify-end">
                  <Button
                    variant="primary"
                    icon={<Save size={14} />}
                    loading={saving.notifications}
                    onClick={handleSaveNotifications}
                  >
                    Save
                  </Button>
                </div>
              </Card>
            )}

            {/* Appearance - Properly placed inside tab */}
            {activeTab === 'appearance' && (
              <Card padding="lg" className="overflow-hidden max-w-full">
                <div className="flex items-center gap-2 mb-3">
                  <Palette size={16} className="text-primary-600 dark:text-primary-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 truncate">Appearance</h2>
                </div>

                {/* Current Theme Status */}
                <div className="mb-3 p-1.5 rounded-card bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <ThemeIcon size={14} className="text-primary-600 dark:text-primary-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                        Theme: <span className="text-primary-600 dark:text-primary-400 capitalize">{theme}</span>
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Color: <span className="capitalize">{primaryColor}</span> • Font: <span className="capitalize">{fontSize}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Theme */}
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Theme</h3>
                  <div className="grid grid-cols-3 gap-1">
                    {THEMES.map(t => {
                      const Icon = t.icon;
                      const isActive = theme === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => setTheme(t.value)}
                          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-card border-2 transition-all ${isActive
                            ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                        >
                          <div className={`p-0.5 rounded-card ${isActive
                            ? 'bg-primary-100 dark:bg-primary-800'
                            : 'bg-slate-100 dark:bg-slate-700'
                            }`}>
                            <Icon size={12} className={isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400'} />
                          </div>
                          <span className={`text-[10px] font-medium ${isActive
                            ? 'text-primary-700 dark:text-primary-300'
                            : 'text-slate-600 dark:text-slate-400'
                            }`}>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Color */}
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Primary Color</h3>
                  <div className="flex flex-wrap gap-1">
                    {PRIMARY_COLORS.map(c => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setPrimaryColor(c.value)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-card border-2 transition-all ${primaryColor === c.value
                          ? 'border-slate-800 dark:border-slate-200'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                        <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 hidden sm:inline">{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size */}
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Font Size</h3>
                  <div className="flex flex-wrap gap-1">
                    {FONT_SIZES.map(f => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => setFontSize(f.value)}
                        className={`px-2 py-0.5 rounded-card border-2 text-xs font-medium transition-all ${fontSize === f.value
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'
                          }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Compact Mode */}
                <div className="mb-3">
                  <Toggle
                    label="Compact Mode"
                    description="Reduce padding for denser layout"
                    checked={compactMode}
                    onChange={setCompactMode}
                  />
                </div>

                <div className="mt-2 flex justify-end">
                  <Button variant="primary" icon={<Save size={14} />} onClick={handleSaveAppearance}>
                    Save
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );
}