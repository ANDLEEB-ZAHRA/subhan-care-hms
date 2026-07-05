import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import StaffLogin from './pages/auth/StaffLogin';
import StaffSignup from './pages/auth/StaffSignup';
import PatientLogin from './pages/auth/PatientLogin';
import PatientSignup from './pages/auth/PatientSignup';
import ForgotPassword from './pages/auth/ForgotPassword';
import OTPVerification from './pages/auth/OTPVerification';
import ResetPassword from './pages/auth/ResetPassword';
import SuccessScreen from './pages/auth/SuccessScreen';
import EmailVerified from './pages/auth/EmailVerified';

import AdminDashboard from './pages/dashboard/AdminDashboard';
import DoctorDashboard from './pages/dashboard/DoctorDashboard';
import ReceptionistDashboard from './pages/dashboard/ReceptionistDashboard';
import PharmacistDashboard from './pages/dashboard/PharmacistDashboard';
import BillingDashboard from './pages/dashboard/BillingDashboard';
import PatientDashboard from './pages/dashboard/PatientDashboard';
import ContactMessages from './pages/dashboard/ContactMessages';

import { ROUTES } from './constants';
import { useAuth } from './hooks/useAuth';
import Spinner from './components/Spinner';

function RoleBasedDashboard() {
  const { profile, loading } = useAuth();

  if (loading) return <Spinner fullScreen />;
  if (!profile) return <Navigate to={ROUTES.HOME} replace />;

  const dashboards: Record<string, React.ReactNode> = {
    admin: <AdminDashboard />,
    doctor: <DoctorDashboard />,
    receptionist: <ReceptionistDashboard />,
    pharmacist: <PharmacistDashboard />,
    billing_staff: <BillingDashboard />,
    patient: <PatientDashboard />,
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        {dashboards[profile.role] ?? <PatientDashboard />}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ContactMessagesPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ContactMessages />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path={ROUTES.HOME} element={<LandingPage />} />
          <Route path={ROUTES.STAFF_LOGIN} element={<StaffLogin />} />
          <Route path={ROUTES.STAFF_SIGNUP} element={<StaffSignup />} />
          <Route path={ROUTES.PATIENT_LOGIN} element={<PatientLogin />} />
          <Route path={ROUTES.PATIENT_SIGNUP} element={<PatientSignup />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
          <Route path={ROUTES.OTP_VERIFY} element={<OTPVerification />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPassword />} />
          <Route path={ROUTES.AUTH_SUCCESS} element={<SuccessScreen />} />
          <Route path="/auth/verify-email" element={<EmailVerified />} />

          {/* Protected dashboards */}
          <Route path={ROUTES.DASHBOARD} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.PATIENTS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.DOCTORS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.APPOINTMENTS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.PRESCRIPTIONS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.BILLING} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.INVENTORY} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.REPORTS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.STAFF} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.SETTINGS} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.CONTACT_MESSAGES} element={<ContactMessagesPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
