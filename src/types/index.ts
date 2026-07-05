export type UserRole =
  | 'admin'
  | 'doctor'
  | 'receptionist'
  | 'pharmacist'
  | 'billing_staff'
  | 'patient';

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string | null;
  staff_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string | null;
  profile: UserProfile | null;
}

export type PortalType = 'staff' | 'patient';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles: UserRole[];
}
