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
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import {
  getHospitalSettings,
  updateHospitalSettings,
  createNotification,
  getDoctorByProfileId,
  updateDoctor,
} from '../../services/hospitalService';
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
  { id: 'hospital', label: 'Hospital Information', icon: Building2, roles: ['admin'] },
  { id: 'profile', label: 'Profile', icon: User, roles: ALL_ROLES },
  { id: 'preferences', label: 'System Preferences', icon: Sliders, roles: ['admin'] },
  { id: 'notifications', label: 'Notifications', icon: Bell, roles: ['admin', 'doctor', 'receptionist'] },
  { id: 'appearance', label: 'Appearance', icon: Palette, roles: ALL_ROLES },
];

const CURRENCIES = [
  { value: 'PKR', label: 'PKR - Pakistani Rupee' },
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'INR', label: 'INR - Indian Rupee' },
  { value: 'AED', label: 'AED - UAE Dirham' },
];

const TIMEZONES = [
  { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'America/New_York', label: 'America/New_York (EST)' },
  { value: 'Europe/London', label: 'Europe/London (GMT)' },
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

function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
        {description && <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:ring-offset-2 ${checked ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 mt-0.5 ${checked ? 'translate-x-5' : 'translate-x-0.5'
          }`} />
      </button>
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      {children}
      {hint && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

const INPUT_CLASS = 'w-full rounded-card border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 input-height px-3 text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-700 focus:border-primary-500 dark:focus:border-primary-500';

export default function SettingsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const { profile, user } = useAuth();
  const userRole = profile?.role ?? 'receptionist';

  const availableTabs = TABS.filter(t => t.roles.includes(userRole));
  const [activeTab, setActiveTab] = useState<TabId>(availableTabs[0]?.id ?? 'profile');

  const [loading, setLoading] = useState(true);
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

  const loadSettings = useCallback(async () => {
    setLoading(true);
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
    } catch (err) {
      addToast('error', 'Failed to load settings.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [userRole, profile?.id, profile?.full_name, addToast]);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  async function handleSaveHospital() {
    setSaving(s => ({ ...s, hospital: true }));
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
    } catch (err) {
      addToast('error', 'Failed to save hospital information.');
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, hospital: false }));
    }
  }

  async function handleSaveProfile() {
    if (!profile?.id) { addToast('error', 'Unable to identify user.'); return; }
    setSaving(s => ({ ...s, profile: true }));
    try {
      const { error } = await supabase.from('profiles').update({ full_name: fullName }).eq('id', profile.id);
      if (error) throw error;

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
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update profile.');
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
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      addToast('success', 'Password changed successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to change password.');
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, password: false }));
    }
  }

  async function handleSavePreferences() {
    setSaving(s => ({ ...s, preferences: true }));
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
    } catch (err) {
      addToast('error', 'Failed to save preferences.');
      console.error(err);
    } finally {
      setSaving(s => ({ ...s, preferences: false }));
    }
  }

  async function handleSaveNotifications() {
    setSaving(s => ({ ...s, notifications: true }));
    try {
      if (userRole === 'admin') {
        const updated = await updateHospitalSettings({
          enable_email_notifications: settings.enable_email_notifications,
          enable_sms_notifications: settings.enable_sms_notifications,
        });
        setSettings(updated);
      }
      await createNotification({
        title: 'Notification Settings Updated',
        message: 'Your notification preferences have been updated.',
        type: 'system',
        user_id: profile?.id ?? null,
      });
      addToast('success', 'Notification settings saved.');
    } catch (err) {
      addToast('error', 'Failed to save notification settings.');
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

  const getThemeIcon = (themeValue: string) => {
    const found = THEMES.find(t => t.value === themeValue);
    return found ? found.icon : Sun;
  };
  const ThemeIcon = getThemeIcon(theme);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={40} className="animate-spin text-primary-600" />
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Loading settings…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* CSS Styles for appearance settings */}
      <style>{`
        /* Dark mode support */
        .dark {
          --bg-primary: #0f172a;
          --bg-secondary: #1e293b;
          --text-primary: #f1f5f9;
          --text-secondary: #94a3b8;
          --border-color: #334155;
        }

        /* Dark mode overrides for common elements */
        .dark body {
          background-color: #0f172a;
          color: #f1f5f9;
        }

        .dark .bg-white {
          background-color: #1e293b !important;
        }

        .dark .bg-slate-50 {
          background-color: #1e293b !important;
        }

        .dark .bg-slate-100 {
          background-color: #334155 !important;
        }

        .dark .text-slate-800 {
          color: #f1f5f9 !important;
        }

        .dark .text-slate-700 {
          color: #e2e8f0 !important;
        }

        .dark .text-slate-600 {
          color: #cbd5e1 !important;
        }

        .dark .text-slate-500 {
          color: #94a3b8 !important;
        }

        .dark .text-slate-400 {
          color: #64748b !important;
        }

        .dark .border-slate-200 {
          border-color: #334155 !important;
        }

        .dark .border-slate-100 {
          border-color: #1e293b !important;
        }

        .dark .divide-slate-100 > * + * {
          border-color: #334155 !important;
        }

        .dark .hover\\:bg-slate-50:hover {
          background-color: #334155 !important;
        }

        .dark .hover\\:bg-slate-100:hover {
          background-color: #334155 !important;
        }

        .dark .hover\\:bg-slate-200:hover {
          background-color: #475569 !important;
        }

        /* Card dark mode */
        .dark .bg-white.rounded-card {
          background-color: #1e293b !important;
          border-color: #334155 !important;
        }

        /* Input dark mode */
        .dark input, .dark select {
          background-color: #0f172a !important;
          border-color: #334155 !important;
          color: #f1f5f9 !important;
        }

        .dark input:disabled, .dark select:disabled {
          background-color: #1e293b !important;
          opacity: 0.6;
        }

        .dark input::placeholder {
          color: #64748b !important;
        }

        /* Primary color CSS variables */
        :root {
          --primary-color: #2563eb;
          --primary-50: #2563eb14;
          --primary-100: #2563eb33;
          --primary-200: #2563eb66;
          --primary-300: #2563eb99;
          --primary-400: #2563ebbb;
          --primary-500: #2563eb;
          --primary-600: #2563ebcc;
          --primary-700: #2563eb99;
        }

        [data-primary="blue"] {
          --primary-color: #2563eb;
        }
        [data-primary="green"] {
          --primary-color: #16a34a;
        }
        [data-primary="teal"] {
          --primary-color: #0d9488;
        }
        [data-primary="orange"] {
          --primary-color: #ea580c;
        }
        [data-primary="rose"] {
          --primary-color: #e11d48;
        }

        /* Apply primary color to common elements */
        .bg-primary-50 {
          background-color: var(--primary-50) !important;
        }
        .bg-primary-100 {
          background-color: var(--primary-100) !important;
        }
        .bg-primary-200 {
          background-color: var(--primary-200) !important;
        }
        .bg-primary-300 {
          background-color: var(--primary-300) !important;
        }
        .bg-primary-400 {
          background-color: var(--primary-400) !important;
        }
        .bg-primary-500 {
          background-color: var(--primary-500) !important;
        }
        .bg-primary-600 {
          background-color: var(--primary-600) !important;
        }
        .bg-primary-700 {
          background-color: var(--primary-700) !important;
        }
        .text-primary-50 {
          color: var(--primary-50) !important;
        }
        .text-primary-100 {
          color: var(--primary-100) !important;
        }
        .text-primary-200 {
          color: var(--primary-200) !important;
        }
        .text-primary-300 {
          color: var(--primary-300) !important;
        }
        .text-primary-400 {
          color: var(--primary-400) !important;
        }
        .text-primary-500 {
          color: var(--primary-500) !important;
        }
        .text-primary-600 {
          color: var(--primary-600) !important;
        }
        .text-primary-700 {
          color: var(--primary-700) !important;
        }
        .border-primary-500 {
          border-color: var(--primary-500) !important;
        }
        .border-primary-600 {
          border-color: var(--primary-600) !important;
        }
        .ring-primary-200 {
          --tw-ring-color: var(--primary-200) !important;
        }
        .focus\\:ring-primary-200:focus {
          --tw-ring-color: var(--primary-200) !important;
        }
        .focus\\:border-primary-500:focus {
          border-color: var(--primary-500) !important;
        }

        /* Font size support */
        [data-font-size="small"] {
          font-size: 14px;
        }
        [data-font-size="medium"] {
          font-size: 16px;
        }
        [data-font-size="large"] {
          font-size: 18px;
        }

        /* Compact mode */
        .compact .p-4 {
          padding: 0.5rem !important;
        }
        .compact .p-6 {
          padding: 0.75rem !important;
        }
        .compact .px-4 {
          padding-left: 0.5rem !important;
          padding-right: 0.5rem !important;
        }
        .compact .py-2 {
          padding-top: 0.25rem !important;
          padding-bottom: 0.25rem !important;
        }
        .compact .py-3 {
          padding-top: 0.375rem !important;
          padding-bottom: 0.375rem !important;
        }
        .compact .gap-4 {
          gap: 0.5rem !important;
        }
        .compact .gap-6 {
          gap: 0.75rem !important;
        }
        .compact .space-y-4 > * + * {
          margin-top: 0.5rem !important;
        }
        .compact .space-y-6 > * + * {
          margin-top: 0.75rem !important;
        }
        .compact .mb-4 {
          margin-bottom: 0.5rem !important;
        }
        .compact .mb-6 {
          margin-bottom: 0.75rem !important;
        }
        .compact .mt-4 {
          margin-top: 0.5rem !important;
        }
        .compact .mt-6 {
          margin-top: 0.75rem !important;
        }
        .compact .input-height {
          height: 2.25rem !important;
        }
        .compact .h-10 {
          height: 2.25rem !important;
        }
        .compact .min-h-\\[60vh\\] {
          min-height: 40vh !important;
        }

        /* Card dark mode fix */
        .dark .shadow-sm {
          --tw-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.5) !important;
        }
        .dark .shadow {
          --tw-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.5), 0 1px 2px -1px rgb(0 0 0 / 0.5) !important;
        }

        /* Toast dark mode */
        .dark .toast-success {
          background-color: #065f46 !important;
          color: #f1f5f9 !important;
        }
        .dark .toast-error {
          background-color: #991b1b !important;
          color: #f1f5f9 !important;
        }
        .dark .toast-info {
          background-color: #1e3a5f !important;
          color: #f1f5f9 !important;
        }

        /* Button dark mode overrides */
        .dark .bg-primary-600 {
          background-color: var(--primary-600) !important;
        }
        .dark .bg-primary-600:hover {
          background-color: var(--primary-700) !important;
        }
        .dark .text-white {
          color: #f1f5f9 !important;
        }
        .dark .bg-slate-100 {
          background-color: #334155 !important;
        }
        .dark .text-slate-700 {
          color: #e2e8f0 !important;
        }
        .dark .hover\\:bg-slate-200:hover {
          background-color: #475569 !important;
        }

        /* Select dropdown dark mode */
        .dark select option {
          background-color: #1e293b !important;
          color: #f1f5f9 !important;
        }

        /* Scrollbar dark mode */
        .dark ::-webkit-scrollbar {
          background-color: #1e293b;
        }
        .dark ::-webkit-scrollbar-thumb {
          background-color: #334155;
        }
        .dark ::-webkit-scrollbar-thumb:hover {
          background-color: #475569;
        }

        /* Toggle switch dark mode */
        .dark .bg-slate-300 {
          background-color: #475569 !important;
        }
      `}</style>

      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Settings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {userRole === 'admin'
              ? 'Manage hospital information, system preferences, and your profile.'
              : 'Manage your profile and personal preferences.'}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Tab navigation */}
          <Card padding="sm" className="lg:w-64 shrink-0 lg:sticky lg:top-6 self-start">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
              {availableTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-card text-sm font-medium transition-all duration-200 whitespace-nowrap ${isActive
                      ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                  >
                    <Icon size={18} className={isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500'} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </Card>

          <div className="flex-1 min-w-0">
            {/* Hospital Information */}
            {activeTab === 'hospital' && userRole === 'admin' && (
              <Card padding="lg">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                    <Building2 size={20} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Hospital Information</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Basic details about your hospital.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  <div className="md:col-span-2">
                    <Field label="Logo URL" htmlFor="logo_url" hint="Paste a URL to your hospital logo.">
                      <input id="logo_url" type="url" value={settings.logo_url ?? ''} onChange={e => setSettings(s => ({ ...s, logo_url: e.target.value }))} placeholder="https://example.com/logo.png" className={INPUT_CLASS} />
                    </Field>
                  </div>
                </div>
                {settings.logo_url && (
                  <div className="mt-4 flex items-center gap-3 p-3 rounded-card bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                    <img src={settings.logo_url} alt="Logo preview" className="h-12 w-12 rounded-card object-cover border border-slate-200 dark:border-slate-600" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    <span className="text-xs text-slate-500 dark:text-slate-400">Logo preview</span>
                  </div>
                )}
                <div className="mt-6 flex justify-end">
                  <Button variant="primary" icon={<Save size={16} />} loading={saving.hospital} onClick={handleSaveHospital}>Save Hospital Info</Button>
                </div>
              </Card>
            )}

            {/* Profile */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <Card padding="lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                      <User size={20} className="text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">My Profile</h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Update your personal information.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                    <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700">
                      <div className="flex items-center gap-2 mb-4">
                        <Stethoscope size={18} className="text-primary-600 dark:text-primary-400" />
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Doctor Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <Field label="Specialization" htmlFor="specialization">
                          <input id="specialization" type="text" value={doctorProfile.specialization} onChange={e => setDoctorProfile(p => p ? { ...p, specialization: e.target.value } : p)} placeholder="e.g. Cardiology" className={INPUT_CLASS} />
                        </Field>
                        <Field label="License Number" htmlFor="license_number">
                          <input id="license_number" type="text" value={doctorProfile.licenseNumber} onChange={e => setDoctorProfile(p => p ? { ...p, licenseNumber: e.target.value } : p)} placeholder="e.g. PMC-12345" className={INPUT_CLASS} />
                        </Field>
                        <Field label="Qualifications" htmlFor="qualifications" hint="Separate with commas">
                          <input id="qualifications" type="text" value={doctorProfile.qualifications} onChange={e => setDoctorProfile(p => p ? { ...p, qualifications: e.target.value } : p)} placeholder="MBBS, FCPS" className={INPUT_CLASS} />
                        </Field>
                        <Field label="Consultation Fee (PKR)" htmlFor="consultation_fee">
                          <input id="consultation_fee" type="number" min={0} value={doctorProfile.consultationFee} onChange={e => setDoctorProfile(p => p ? { ...p, consultationFee: e.target.value } : p)} className={INPUT_CLASS} />
                        </Field>
                        <div className="md:col-span-2">
                          <Toggle label="Available for appointments" checked={doctorProfile.isAvailable} onChange={val => setDoctorProfile(p => p ? { ...p, isAvailable: val } : p)} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex justify-end">
                    <Button variant="primary" icon={<Save size={16} />} loading={saving.profile} onClick={handleSaveProfile}>Save Profile</Button>
                  </div>
                </Card>

                <Card padding="lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                      <Lock size={20} className="text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Change Password</h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Choose a strong password (min 6 characters).</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Field label="New Password" htmlFor="new_password">
                      <input id="new_password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
                    </Field>
                    <Field label="Confirm Password" htmlFor="confirm_password">
                      <input id="confirm_password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
                    </Field>
                  </div>
                  {passwordError && <p className="mt-3 text-xs text-danger-500 font-medium">{passwordError}</p>}
                  <div className="mt-6 flex justify-end">
                    <Button variant="primary" icon={<Lock size={16} />} loading={saving.password} onClick={handleChangePassword} disabled={!newPassword || !confirmPassword}>Change Password</Button>
                  </div>
                </Card>
              </div>
            )}

            {/* Preferences */}
            {activeTab === 'preferences' && userRole === 'admin' && (
              <Card padding="lg">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                    <Sliders size={20} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">System Preferences</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Configure defaults for currency, scheduling, and alerts.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  <Field label="Appointment Slot Duration" htmlFor="slot_duration" hint="Default length for each slot.">
                    <select id="slot_duration" value={settings.appointment_slot_duration} onChange={e => setSettings(s => ({ ...s, appointment_slot_duration: Number(e.target.value) }))} className={INPUT_CLASS}>
                      {SLOT_DURATIONS.map(d => <option key={d} value={d}>{d} minutes</option>)}
                    </select>
                  </Field>
                  <Field label="Low Stock Threshold" htmlFor="low_stock" hint="Alert when inventory falls to this level.">
                    <input id="low_stock" type="number" min={0} value={settings.low_stock_threshold} onChange={e => setSettings(s => ({ ...s, low_stock_threshold: Number(e.target.value) }))} className={INPUT_CLASS} />
                  </Field>
                  <Field label="Expiry Alert Days" htmlFor="expiry_days" hint="Alert before items expire.">
                    <input id="expiry_days" type="number" min={0} value={settings.expiry_alert_days} onChange={e => setSettings(s => ({ ...s, expiry_alert_days: Number(e.target.value) }))} className={INPUT_CLASS} />
                  </Field>
                </div>
                <div className="mt-6 flex justify-end">
                  <Button variant="primary" icon={<Save size={16} />} loading={saving.preferences} onClick={handleSavePreferences}>Save Preferences</Button>
                </div>
              </Card>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <Card padding="lg">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                    <Bell size={20} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Notification Preferences</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Choose how you want to receive notifications.</p>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                  {userRole === 'admin' && (
                    <>
                      <Toggle label="Email Notifications" description="Receive notifications via email." checked={settings.enable_email_notifications} onChange={val => setSettings(s => ({ ...s, enable_email_notifications: val }))} />
                      <Toggle label="SMS Notifications" description="Receive notifications via SMS." checked={settings.enable_sms_notifications} onChange={val => setSettings(s => ({ ...s, enable_sms_notifications: val }))} />
                    </>
                  )}
                  {userRole !== 'admin' && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-4">Notification preferences are managed by your administrator. You will receive notifications for events relevant to your role.</p>
                  )}
                </div>
                {userRole === 'admin' && (
                  <div className="mt-6 flex justify-end">
                    <Button variant="primary" icon={<Save size={16} />} loading={saving.notifications} onClick={handleSaveNotifications}>Save Notification Settings</Button>
                  </div>
                )}
              </Card>
            )}

            {/* Appearance */}
            {activeTab === 'appearance' && (
              <Card padding="lg">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-card bg-primary-50 dark:bg-primary-900/30">
                    <Palette size={20} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Appearance</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Personalize how the dashboard looks. Changes apply instantly.</p>
                  </div>
                </div>

                <div className="mb-6 p-4 rounded-card bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <ThemeIcon size={24} className="text-primary-600 dark:text-primary-400" />
                    <div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Current Theme: <span className="text-primary-600 dark:text-primary-400 capitalize">{theme}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Primary Color: <span className="capitalize">{primaryColor}</span> • Font Size: <span className="capitalize">{fontSize}</span> • {compactMode ? 'Compact Mode: ON' : 'Compact Mode: OFF'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Theme</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {THEMES.map(t => {
                      const Icon = t.icon;
                      const isActive = theme === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => setTheme(t.value)}
                          className={`flex flex-col items-center gap-3 p-5 rounded-card border-2 transition-all duration-200 ${isActive
                            ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                        >
                          <div className={`p-3 rounded-card ${isActive
                            ? 'bg-primary-100 dark:bg-primary-800'
                            : 'bg-slate-100 dark:bg-slate-700'
                            }`}>
                            <Icon size={24} className={isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400'} />
                          </div>
                          <span className={`text-sm font-medium ${isActive
                            ? 'text-primary-700 dark:text-primary-300'
                            : 'text-slate-600 dark:text-slate-400'
                            }`}>{t.label}</span>
                          {isActive && (
                            <div className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 font-medium">
                              <Check size={14} />Active
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                    <Palette size={16} /> Primary Color
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {PRIMARY_COLORS.map(c => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setPrimaryColor(c.value)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-card border-2 transition-all ${primaryColor === c.value
                          ? 'border-slate-800 dark:border-slate-200'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                      >
                        <span className="w-5 h-5 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{c.label}</span>
                        {primaryColor === c.value && <Check size={14} className="text-slate-800 dark:text-slate-200" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                    <Type size={16} /> Font Size
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {FONT_SIZES.map(f => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => setFontSize(f.value)}
                        className={`px-4 py-2 rounded-card border-2 text-sm font-medium transition-all ${fontSize === f.value
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'
                          }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 p-3 rounded-card bg-slate-50 dark:bg-slate-800">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Preview: <span className="font-medium">This is how text will look</span>
                    </p>
                  </div>
                </div>

                <div className="mb-6">
                  <Toggle
                    label="Compact Mode"
                    description="Reduce padding and spacing for a denser layout."
                    checked={compactMode}
                    onChange={setCompactMode}
                  />
                </div>

                <div className="mt-6 flex justify-end">
                  <Button variant="primary" icon={<Save size={16} />} onClick={handleSaveAppearance}>
                    Save Appearance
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