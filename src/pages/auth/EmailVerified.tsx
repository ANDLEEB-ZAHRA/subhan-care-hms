import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, ArrowRight, Loader2 } from 'lucide-react';
import { Stethoscope } from 'lucide-react';
import Button from '../../components/Button';
import { ROUTES } from '../../constants';
import { supabase } from '../../services/supabase';

export default function EmailVerified() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Get the token from URL params
        const token = searchParams.get('token') ?? searchParams.get('access_token');
        const type = searchParams.get('type');

        if (!token) {
          // Try to get from hash (Supabase sometimes sends it there)
          const hash = window.location.hash.substring(1);
          const params = new URLSearchParams(hash);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');

          if (accessToken && refreshToken) {
            // Set the session
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (error) throw error;
            setStatus('success');
            setMessage('Your email has been verified successfully!');
            setTimeout(() => navigate(ROUTES.DASHBOARD), 3000);
          } else {
            throw new Error('No verification token found');
          }
        } else {
          // Verify with token
          const { error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: type === 'recovery' ? 'recovery' : 'email',
          });

          if (error) throw error;
          setStatus('success');
          setMessage('Your email has been verified successfully!');
          setTimeout(() => navigate(ROUTES.DASHBOARD), 3000);
        }
      } catch (err) {
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Verification failed. The link may have expired.');
      }
    };

    verifyEmail();
  }, [searchParams, navigate]);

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
          <div className="bg-white rounded-card shadow-auth border border-slate-100 p-8">
            {status === 'loading' && (
              <>
                <Loader2 size={48} className="mx-auto text-primary-600 animate-spin mb-4" />
                <h1 className="text-xl font-bold text-slate-800 mb-2">Verifying your email...</h1>
                <p className="text-slate-500 text-sm">Please wait while we confirm your email address.</p>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={32} className="text-secondary-600" />
                </div>
                <h1 className="text-xl font-bold text-slate-800 mb-2">Email Verified!</h1>
                <p className="text-slate-500 text-sm mb-6">{message}</p>
                <Link to={ROUTES.DASHBOARD}>
                  <Button fullWidth size="lg" icon={<ArrowRight size={16} />}>
                    Go to Dashboard
                  </Button>
                </Link>
              </>
            )}

            {status === 'error' && (
              <>
                <div className="w-16 h-16 bg-danger-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle size={32} className="text-danger-600" />
                </div>
                <h1 className="text-xl font-bold text-slate-800 mb-2">Verification Failed</h1>
                <p className="text-slate-500 text-sm mb-6">{message}</p>
                <div className="flex flex-col gap-3">
                  <Link to={ROUTES.PATIENT_LOGIN}>
                    <Button fullWidth variant="primary">
                      Go to Sign In
                    </Button>
                  </Link>
                  <Link to={ROUTES.HOME}>
                    <Button fullWidth variant="ghost">
                      Back to Home
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
