export const APP_NAME = 'Subhan Care HMS';
export const APP_TAGLINE = 'Advanced Hospital Management System';

export const ROUTES = {
  HOME: '/',
  STAFF_LOGIN: '/staff/login',
  STAFF_SIGNUP: '/staff/signup',
  PATIENT_LOGIN: '/patient/login',
  PATIENT_SIGNUP: '/patient/signup',
  FORGOT_PASSWORD: '/auth/forgot-password',
  OTP_VERIFY: '/auth/verify-otp',
  RESET_PASSWORD: '/auth/reset-password',
  AUTH_SUCCESS: '/auth/success',
  DASHBOARD: '/dashboard',
  PATIENTS: '/dashboard/patients',
  DOCTORS: '/dashboard/doctors',
  APPOINTMENTS: '/dashboard/appointments',
  PRESCRIPTIONS: '/dashboard/prescriptions',
  BILLING: '/dashboard/billing',
  INVENTORY: '/dashboard/inventory',
  REPORTS: '/dashboard/reports',
  STAFF: '/dashboard/staff',
  SETTINGS: '/dashboard/settings',
  CONTACT_MESSAGES: '/dashboard/contact-messages',
} as const;

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  pharmacist: 'Pharmacist',
  billing_staff: 'Billing Staff',
  patient: 'Patient',
};

export const STAFF_ID_PREFIXES: Record<string, string> = {
  'SC-ADM': 'admin',
  'SC-DOC': 'doctor',
  'SC-RCP': 'receptionist',
  'SC-PHR': 'pharmacist',
  'SC-BLG': 'billing_staff',
};

export const STAFF_ID_PATTERN = /^SC-(ADM|DOC|RCP|PHR|BLG)-\d{5}$/;

export const DEMO_STAFF_IDS = [
  { id: 'SC-ADM-00001', role: 'Administrator', color: 'text-purple-700 bg-purple-50' },
  { id: 'SC-DOC-00001', role: 'Doctor', color: 'text-primary-700 bg-primary-50' },
  { id: 'SC-RCP-00001', role: 'Receptionist', color: 'text-teal-700 bg-teal-50' },
  { id: 'SC-PHR-00001', role: 'Pharmacist', color: 'text-orange-700 bg-orange-50' },
  { id: 'SC-BLG-00001', role: 'Billing Staff', color: 'text-secondary-700 bg-secondary-50' },
];

export const STAFF_ROLES = ['admin', 'doctor', 'receptionist', 'pharmacist', 'billing_staff'] as const;

export const SESSION_TIMEOUT_MINUTES = 15;

export const PRIMARY_COLOR = '#2563EB';
export const SECONDARY_COLOR = '#22C55E';
export const DANGER_COLOR = '#EF4444';
