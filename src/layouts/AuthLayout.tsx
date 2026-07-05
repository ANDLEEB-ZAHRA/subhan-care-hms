import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ArrowLeft } from 'lucide-react';
import { ROUTES } from '../constants';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  backLink?: { label: string; to: string };
  portalType?: 'staff' | 'patient';
}

export default function AuthLayout({ children, title, subtitle, backLink, portalType }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="w-full px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center group-hover:bg-primary-700 transition-colors">
              <Stethoscope size={16} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-sm leading-none">Subhan Care</p>
              <p className="text-xs text-slate-500 leading-none mt-0.5">Hospital Management System</p>
            </div>
          </Link>

          {portalType && (
            <span className={[
              'px-3 py-1 rounded-full text-xs font-semibold',
              portalType === 'staff'
                ? 'bg-primary-100 text-primary-700'
                : 'bg-secondary-100 text-secondary-700',
            ].join(' ')}>
              {portalType === 'staff' ? 'Staff Portal' : 'Patient Portal'}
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
              className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 transition-colors mb-6"
            >
              <ArrowLeft size={16} />
              {backLink.label}
            </Link>
          )}

          <div className="bg-white rounded-card shadow-auth border border-slate-100 p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-800 mb-1">{title}</h1>
              <p className="text-slate-500 text-sm">{subtitle}</p>
            </div>
            {children}
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            &copy; {new Date().getFullYear()} Subhan Care HMS. All rights reserved.
          </p>
        </div>
      </main>
    </div>
  );
}
