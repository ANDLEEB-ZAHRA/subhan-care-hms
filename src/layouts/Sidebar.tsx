import { useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Calendar,
  FileText,
  Receipt,
  Package,
  BarChart3,
  UserCog,
  Settings,
  ChevronRight,
  Activity,
  Pill,
  User,
  Bell,
  ClipboardList,
  DollarSign,
  Mail,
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

const ADMIN_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['admin'] },
  { icon: Users, label: 'Patients', path: ROUTES.PATIENTS, roles: ['admin'] },
  { icon: UserCheck, label: 'Doctors', path: ROUTES.DOCTORS, roles: ['admin'] },
  { icon: UserCog, label: 'Staff', path: ROUTES.STAFF, roles: ['admin'] },
  { icon: Calendar, label: 'Appointments', path: ROUTES.APPOINTMENTS, roles: ['admin'] },
  { icon: Receipt, label: 'Billing', path: ROUTES.BILLING, roles: ['admin'] },
  { icon: Package, label: 'Inventory', path: ROUTES.INVENTORY, roles: ['admin'] },
  { icon: BarChart3, label: 'Reports', path: ROUTES.REPORTS, roles: ['admin'] },
  { icon: Mail, label: 'Messages', path: ROUTES.CONTACT_MESSAGES, roles: ['admin'] },
  { icon: Settings, label: 'Settings', path: ROUTES.SETTINGS, roles: ['admin'] },
];

const DOCTOR_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['doctor'] },
  { icon: Calendar, label: 'My Schedule', path: ROUTES.APPOINTMENTS, roles: ['doctor'], badge: '3' },
  { icon: Users, label: 'My Patients', path: ROUTES.PATIENTS, roles: ['doctor'] },
  { icon: FileText, label: 'Prescriptions', path: ROUTES.PRESCRIPTIONS, roles: ['doctor'] },
  { icon: Activity, label: 'Lab Reports', path: ROUTES.REPORTS, roles: ['doctor'] },
];

const RECEPTIONIST_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['receptionist'] },
  { icon: UserCog, label: 'Register Patient', path: ROUTES.PATIENTS, roles: ['receptionist'] },
  { icon: Calendar, label: 'Appointments', path: ROUTES.APPOINTMENTS, roles: ['receptionist'], badge: '5' },
  { icon: UserCheck, label: 'Doctors', path: ROUTES.DOCTORS, roles: ['receptionist'] },
  { icon: ClipboardList, label: 'Queue', path: ROUTES.APPOINTMENTS, roles: ['receptionist'] },
];

const PHARMACIST_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['pharmacist'] },
  { icon: FileText, label: 'Prescriptions', path: ROUTES.PRESCRIPTIONS, roles: ['pharmacist'], badge: '12' },
  { icon: Package, label: 'Inventory', path: ROUTES.INVENTORY, roles: ['pharmacist'] },
  { icon: Pill, label: 'Dispense', path: ROUTES.PRESCRIPTIONS, roles: ['pharmacist'] },
];

const BILLING_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['billing_staff'] },
  { icon: Receipt, label: 'Invoices', path: ROUTES.BILLING, roles: ['billing_staff'] },
  { icon: DollarSign, label: 'Payments', path: ROUTES.BILLING, roles: ['billing_staff'] },
  { icon: BarChart3, label: 'Reports', path: ROUTES.REPORTS, roles: ['billing_staff'] },
];

const PATIENT_NAV: SidebarItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', path: ROUTES.DASHBOARD, roles: ['patient'] },
  { icon: Calendar, label: 'Appointments', path: ROUTES.APPOINTMENTS, roles: ['patient'] },
  { icon: FileText, label: 'Prescriptions', path: ROUTES.PRESCRIPTIONS, roles: ['patient'] },
  { icon: Activity, label: 'Lab Reports', path: ROUTES.REPORTS, roles: ['patient'] },
  { icon: Receipt, label: 'Bills', path: ROUTES.BILLING, roles: ['patient'] },
  { icon: User, label: 'My Profile', path: ROUTES.SETTINGS, roles: ['patient'] },
];

const ROLE_NAV_MAP: Record<string, SidebarItem[]> = {
  admin: ADMIN_NAV,
  doctor: DOCTOR_NAV,
  receptionist: RECEPTIONIST_NAV,
  pharmacist: PHARMACIST_NAV,
  billing_staff: BILLING_NAV,
  patient: PATIENT_NAV,
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const { profile } = useAuth();
  const role = profile?.role ?? 'patient';

  const navItems = ROLE_NAV_MAP[role] ?? PATIENT_NAV;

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
          'fixed top-16 left-0 bottom-0 z-40 bg-white border-r border-slate-200',
          'flex flex-col transition-all duration-300 ease-in-out',
          open ? 'w-64 translate-x-0' : 'w-64 -translate-x-full lg:translate-x-0 lg:w-64',
        ].join(' ')}
      >
        {/* Role badge */}
        <div className="px-4 py-4 border-b border-slate-100">
          <div className="bg-primary-50 border border-primary-100 rounded-lg px-3 py-2">
            <p className="text-xs text-primary-600 font-medium uppercase tracking-wider">
              {role.replace('_', ' ')}
            </p>
            <p className="text-xs text-primary-400 mt-0.5">Role-based access active</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-3 px-3">
          <p className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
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
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800',
                    ].join(' ')}
                  >
                    <Icon
                      size={18}
                      className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-primary-600'}
                    />
                    <span className="flex-1">{label}</span>
                    {badge && !isActive && (
                      <span className="bg-primary-100 text-primary-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
                        {badge}
                      </span>
                    )}
                    {!isActive && (
                      <ChevronRight size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100">
          <div className="text-center">
            <p className="text-xs text-slate-400">Subhan Care HMS</p>
            <p className="text-xs text-slate-300 mt-0.5">v1.0.0</p>
          </div>
        </div>
      </aside>
    </>
  );
}
