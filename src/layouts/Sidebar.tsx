import { useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Calendar,
  Receipt,
  Package,
  BarChart3,
  UserCog,
  Settings,
  ChevronRight,
  Activity,
  Mail,
  Pill,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants';
import type { UserRole } from '../types';

interface SidebarItem {
  icon: typeof LayoutDashboard;
  label: string;
  path: string;
  roles: UserRole[];
  badge?: string;
}

// Admin Navigation - Added Prescriptions
const ADMIN_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['admin'] },
  { icon: Users, label: 'Patients', path: ROUTES.PATIENTS, roles: ['admin'] },
  { icon: UserCheck, label: 'Doctors', path: ROUTES.DOCTORS, roles: ['admin'] },
  { icon: UserCog, label: 'Staff', path: ROUTES.STAFF, roles: ['admin'] },
  { icon: Calendar, label: 'Appointments', path: ROUTES.APPOINTMENTS, roles: ['admin'] },
  { icon: Pill, label: 'Prescriptions', path: ROUTES.PRESCRIPTIONS, roles: ['admin'] },
  { icon: Receipt, label: 'Billing', path: ROUTES.BILLING, roles: ['admin'] },
  { icon: Package, label: 'Inventory', path: ROUTES.INVENTORY, roles: ['admin'] },
  { icon: BarChart3, label: 'Reports', path: ROUTES.REPORTS, roles: ['admin'] },
  { icon: Mail, label: 'Messages', path: ROUTES.CONTACT_MESSAGES, roles: ['admin'] },
  { icon: Settings, label: 'Settings', path: ROUTES.SETTINGS, roles: ['admin'] },
];

// Doctor Navigation
const DOCTOR_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/doctor/dashboard', roles: ['doctor'] },
  { icon: Calendar, label: 'My Schedule', path: '/doctor/schedule', roles: ['doctor'] },
  { icon: Users, label: 'My Patients', path: '/doctor/patients', roles: ['doctor'] },
  { icon: Pill, label: 'Prescriptions', path: '/doctor/prescriptions', roles: ['doctor'] },
  { icon: Activity, label: 'Lab Reports', path: '/doctor/reports', roles: ['doctor'] },
  { icon: Settings, label: 'Settings', path: '/doctor/settings', roles: ['doctor'] },
];

// Receptionist Navigation
const RECEPTIONIST_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['receptionist'] },
  { icon: Users, label: 'Register Patient', path: ROUTES.PATIENTS, roles: ['receptionist'] },
  { icon: Calendar, label: 'Appointments', path: ROUTES.APPOINTMENTS, roles: ['receptionist'] },
  { icon: Settings, label: 'Settings', path: ROUTES.SETTINGS, roles: ['receptionist'] },
];

// Pharmacist Navigation
const PHARMACIST_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['pharmacist'] },
  { icon: Pill, label: 'Prescriptions', path: ROUTES.PRESCRIPTIONS, roles: ['pharmacist'] },
  { icon: Package, label: 'Inventory', path: ROUTES.INVENTORY, roles: ['pharmacist'] },
  { icon: Settings, label: 'Settings', path: ROUTES.SETTINGS, roles: ['pharmacist'] },
];

// Billing Staff Navigation
const BILLING_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['billing_staff'] },
  { icon: Receipt, label: 'Invoices', path: ROUTES.BILLING, roles: ['billing_staff'] },
  { icon: BarChart3, label: 'Reports', path: ROUTES.REPORTS, roles: ['billing_staff'] },
  { icon: Settings, label: 'Settings', path: ROUTES.SETTINGS, roles: ['billing_staff'] },
];

// Role to Navigation Map
const ROLE_NAV_MAP: Record<string, SidebarItem[]> = {
  admin: ADMIN_NAV,
  doctor: DOCTOR_NAV,
  receptionist: RECEPTIONIST_NAV,
  pharmacist: PHARMACIST_NAV,
  billing_staff: BILLING_NAV,
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const { profile } = useAuth();
  const role = profile?.role ?? 'admin';

  const navItems = ROLE_NAV_MAP[role] ?? ADMIN_NAV;

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={[
          'fixed top-16 left-0 bottom-0 z-40 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700',
          'flex flex-col transition-all duration-300 ease-in-out',
          open ? 'w-64 translate-x-0' : 'w-64 -translate-x-full lg:translate-x-0 lg:w-64',
        ].join(' ')}
      >
        {/* Role badge */}
        <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-700">
          <div className="bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 rounded-lg px-3 py-2">
            <p className="text-xs text-primary-600 dark:text-primary-400 font-medium uppercase tracking-wider">
              {role.replace('_', ' ')}
            </p>
            <p className="text-xs text-primary-400 dark:text-primary-500 mt-0.5">Role-based access active</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-3 px-3">
          <p className="px-3 py-2 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Navigation
          </p>
          <ul className="flex flex-col gap-0.5">
            {navItems.map(({ icon: Icon, label, path, badge }) => {
              const isActive = location.pathname === path;
              return (
                <li key={path + label}>
                  <Link
                    to={path}
                    onClick={onClose}
                    className={[
                      'flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-medium transition-all duration-150 group',
                      isActive
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100',
                    ].join(' ')}
                  >
                    <Icon
                      size={18}
                      className={isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-600 dark:group-hover:text-primary-400'}
                    />
                    <span className="flex-1">{label}</span>
                    {badge && !isActive && (
                      <span className="bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 text-xs font-bold px-1.5 py-0.5 rounded-full">
                        {badge}
                      </span>
                    )}
                    {!isActive && (
                      <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="text-center">
            <p className="text-xs text-slate-400 dark:text-slate-500">Subhan Care HMS</p>
            <p className="text-xs text-slate-300 dark:text-slate-600 mt-0.5">v1.0.0</p>
          </div>
        </div>
      </aside>
    </>
  );
}