import { useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CheckCircle, ArrowRight, Home } from 'lucide-react';
import { Stethoscope } from 'lucide-react';
import Button from '../../components/Button';
import { ROUTES } from '../../constants';

export default function SuccessScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { portalType?: string; message?: string } | null;
  const portalType = state?.portalType ?? 'staff';
  const loginRoute = portalType === 'staff' ? ROUTES.STAFF_LOGIN : ROUTES.PATIENT_LOGIN;

  useEffect(() => {
    const timer = setTimeout(() => navigate(loginRoute), 5000);
    return () => clearTimeout(timer);
  }, [navigate, loginRoute]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex flex-col font-poppins">
      {/* Header */}
      <header className="w-full px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 w-fit group">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center group-hover:bg-primary-700 transition-colors">
              <Stethoscope size={16} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-sm leading-none">Subhan Care</p>
              <p className="text-xs text-slate-500 leading-none mt-0.5">Hospital Management System</p>
            </div>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md text-center">
          {/* Success animation */}
          <div className="relative inline-flex items-center justify-center mb-8">
            <div className="w-24 h-24 bg-secondary-100 rounded-full flex items-center justify-center animate-pulse">
              <div className="w-20 h-20 bg-secondary-50 rounded-full flex items-center justify-center">
                <CheckCircle size={48} className="text-secondary-500" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-card shadow-auth border border-slate-100 p-8 mb-6">
            <h1 className="text-2xl font-bold text-slate-800 mb-2">Password Updated!</h1>
            <p className="text-slate-500 text-sm mb-6">
              Your password has been successfully reset. You can now sign in with your new password.
            </p>

            <div className="bg-secondary-50 border border-secondary-200 rounded-card p-3 mb-6 text-left">
              <div className="flex items-center gap-2">
                <CheckCircle size={16} className="text-secondary-500 shrink-0" />
                <p className="text-sm text-secondary-700 font-medium">Account secured successfully</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link to={loginRoute}>
                <Button fullWidth size="lg" icon={<ArrowRight size={16} />}>
                  Sign In Now
                </Button>
              </Link>
              <Link to={ROUTES.HOME}>
                <Button fullWidth variant="ghost" size="md" icon={<Home size={16} />}>
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Redirecting to login automatically in 5 seconds...
          </p>
        </div>
      </main>
    </div>
  );
}
