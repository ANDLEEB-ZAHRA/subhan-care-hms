import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  User,
  Settings,
  Stethoscope,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { signOut } from '../services/authService';
import { ROUTES, ROLE_LABELS } from '../constants';

interface NavbarProps {
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export default function Navbar({ onToggleSidebar, sidebarOpen }: NavbarProps) {
  const { user, profile } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // sign out errors are non-critical
    }
  };

  const roleLabel = profile?.role ? ROLE_LABELS[profile.role] : 'User';
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const initials = displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 h-16 bg-white border-b border-slate-200 flex items-center px-4 gap-4 shadow-sm">
      {/* Logo + Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link to={ROUTES.DASHBOARD} className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary-600 rounded-md flex items-center justify-center">
            <Stethoscope size={15} className="text-white" />
          </div>
          <span className="font-bold text-slate-800 text-sm hidden sm:block">Subhan Care</span>
        </Link>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setNotifOpen(p => !p); setProfileOpen(false); }}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger-500 rounded-full" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-12 w-72 bg-white rounded-card shadow-card-hover border border-slate-100 py-2 z-50">
              <p className="px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Notifications</p>
              {[
                { title: 'New appointment scheduled', time: '2 min ago', color: 'bg-primary-100' },
                { title: 'Low inventory: Paracetamol', time: '1 hour ago', color: 'bg-warning-100' },
                { title: 'Invoice #INV-0042 generated', time: '3 hours ago', color: 'bg-secondary-100' },
              ].map(n => (
                <button key={n.title} className="w-full px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors text-left">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.color}`} />
                  <div>
                    <p className="text-sm text-slate-700">{n.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{n.time}</p>
                  </div>
                </button>
              ))}
              <div className="px-4 pt-2 border-t border-slate-100 mt-1">
                <button className="text-xs text-primary-600 font-medium hover:text-primary-700">View all notifications</button>
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative">
          <button
            onClick={() => { setProfileOpen(p => !p); setNotifOpen(false); }}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-slate-800 leading-none">{displayName}</p>
              <p className="text-xs text-slate-500 leading-none mt-0.5">{roleLabel}</p>
            </div>
            <ChevronDown size={14} className={`text-slate-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 bg-white rounded-card shadow-card-hover border border-slate-100 py-2 z-50">
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-sm font-semibold text-slate-800">{displayName}</p>
                <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
                <span className="inline-block mt-1.5 px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-medium rounded-full">
                  {roleLabel}
                </span>
              </div>
              <div className="py-1">
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <User size={16} className="text-slate-400" />
                  My Profile
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <Settings size={16} className="text-slate-400" />
                  Settings
                </button>
              </div>
              <div className="pt-1 border-t border-slate-100">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-danger-600 hover:bg-danger-50 transition-colors"
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Click-outside overlay */}
      {(profileOpen || notifOpen) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => { setProfileOpen(false); setNotifOpen(false); }}
        />
      )}
    </nav>
  );
}
