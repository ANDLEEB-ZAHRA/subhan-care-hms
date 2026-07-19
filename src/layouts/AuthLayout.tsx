// src/layouts/AuthLayout.tsx

import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ArrowLeft, Building2, Heart } from 'lucide-react';
import { ROUTES } from '../constants';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  backLink?: { label: string; to: string };
  portalType?: 'staff' | 'patient' | 'admin';
}

export default function AuthLayout({
  children,
  title,
  subtitle,
  backLink,
  portalType = 'staff'
}: AuthLayoutProps) {

  // Get portal color for styling
  const getPortalColor = () => {
    switch (portalType) {
      case 'patient':
        return 'emerald';
      case 'admin':
        return 'purple';
      default:
        return 'primary';
    }
  };

  const color = getPortalColor();

  // Get portal label
  const getPortalLabel = () => {
    switch (portalType) {
      case 'patient':
        return 'Patient Portal';
      case 'admin':
        return 'Admin Portal';
      default:
        return 'Staff Portal';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="w-full px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 group">
            <div className={`w-8 h-8 bg-${color}-600 rounded-lg flex items-center justify-center group-hover:bg-${color}-700 transition-colors`}>
              <Building2 size={16} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-sm leading-none">Subhan Care</p>
              <p className="text-xs text-slate-500 leading-none mt-0.5">Hospital Management System</p>
            </div>
          </Link>

          {portalType && (
            <span className={`px-3 py-1 rounded-full text-xs font-semibold bg-${color}-100 text-${color}-700`}>
              {getPortalLabel()}
            </span>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {backLink && (
            <Link
              to={backLink.to}
              className={`inline-flex items-center gap-2 text-sm text-slate-500 hover:text-${color}-600 transition-colors mb-6`}
            >
              <ArrowLeft size={16} />
              {backLink.label}
            </Link>
          )}

          <div className="bg-white rounded-card shadow-auth border border-slate-100 p-8">
            <div className="mb-6">
              <h1 className={`text-2xl font-bold text-slate-800 mb-1 ${portalType === 'patient' ? 'text-emerald-800' : ''} ${portalType === 'admin' ? 'text-purple-800' : ''}`}>
                {title}
              </h1>
              <p className={`text-slate-500 text-sm ${portalType === 'patient' ? 'text-emerald-600' : ''} ${portalType === 'admin' ? 'text-purple-600' : ''}`}>
                {subtitle}
              </p>
            </div>
            {children}
          </div>

          <div className="flex items-center justify-center gap-2 mt-6">
            <Heart size={12} className="text-rose-400" />
            <p className="text-center text-xs text-slate-400">
              &copy; {new Date().getFullYear()} Subhan Care HMS. All rights reserved.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}