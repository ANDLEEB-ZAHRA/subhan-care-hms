import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import StaffLogin from './pages/auth/StaffLogin';
import StaffSignup from './pages/auth/StaffSignup';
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
import ContactMessages from './pages/dashboard/ContactMessages';
import PatientsPage from './pages/dashboard/PatientsPage';
import DoctorsPage from './pages/dashboard/DoctorsPage';
import AppointmentsPage from './pages/dashboard/AppointmentsPage';
import BillingPage from './pages/dashboard/BillingPage';
import InventoryPage from './pages/dashboard/InventoryPage';
import ReportsPage from './pages/dashboard/ReportsPage';
import SettingsPage from './pages/dashboard/SettingsPage';
import ProfilePage from './pages/dashboard/ProfilePage';
import StaffPage from './pages/dashboard/StaffPage';
import PrescriptionsPage from './pages/dashboard/PrescriptionsPage';

// Doctor pages - Only keep the ones that exist
import DoctorSchedule from './pages/Doctor/DoctorSchedule';
import DoctorPatients from './pages/Doctor/DoctorPatients';
// REMOVED: DoctorPrescriptions, DoctorPrescriptionNew, DoctorPrescriptionDetail (deleted)
import DoctorReports from './pages/Doctor/DoctorReports';
import DoctorSettings from './pages/Doctor/DoctorSettings';
import DoctorAppointments from './pages/Doctor/DoctorAppointments';
import DoctorAppointmentNew from './pages/Doctor/DoctorAppointmentNew';
import DoctorAppointmentDetail from './pages/Doctor/DoctorAppointmentDetail';
import DoctorMedications from './pages/Doctor/DoctorMedications';
import DoctorVitals from './pages/Doctor/DoctorVitals';

import { ROUTES } from './constants';
import { useAuth } from './hooks/useAuth';
import Spinner from './components/Spinner';
import type { UserRole } from './types';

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
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        {dashboards[profile.role] ?? <Navigate to={ROUTES.HOME} replace />}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ProtectedPage({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: UserRole[] }) {
  const { profile, loading } = useAuth();

  if (loading) return <Spinner fullScreen />;
  if (!profile) return <Navigate to={ROUTES.HOME} replace />;

  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <DashboardLayout>
        {children}
      </DashboardLayout>
    </ProtectedRoute>
  );
}

// Role groups
const ALL_ROLES: UserRole[] = ['admin', 'doctor', 'receptionist', 'pharmacist', 'billing_staff'];
const ADMIN_ONLY: UserRole[] = ['admin'];
const ADMIN_DOCTOR_RECEPTIONIST: UserRole[] = ['admin', 'doctor', 'receptionist'];
const ADMIN_PHARMACIST: UserRole[] = ['admin', 'pharmacist'];
const ADMIN_BILLING: UserRole[] = ['admin', 'billing_staff'];
const ADMIN_DOCTOR_PHARMACIST: UserRole[] = ['admin', 'doctor', 'pharmacist'];
const DOCTOR_ONLY: UserRole[] = ['doctor'];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path={ROUTES.HOME} element={<LandingPage />} />
          <Route path={ROUTES.STAFF_LOGIN} element={<StaffLogin />} />
          <Route path={ROUTES.STAFF_SIGNUP} element={<StaffSignup />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
          <Route path={ROUTES.OTP_VERIFY} element={<OTPVerification />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPassword />} />
          <Route path={ROUTES.AUTH_SUCCESS} element={<SuccessScreen />} />
          <Route path="/auth/verify-email" element={<EmailVerified />} />

          {/* Protected dashboards */}
          <Route path={ROUTES.DASHBOARD} element={<RoleBasedDashboard />} />
          <Route path={ROUTES.PATIENTS} element={<ProtectedPage allowedRoles={ADMIN_DOCTOR_RECEPTIONIST}><PatientsPage /></ProtectedPage>} />
          <Route path={ROUTES.DOCTORS} element={<ProtectedPage allowedRoles={ADMIN_ONLY}><DoctorsPage /></ProtectedPage>} />
          <Route path={ROUTES.APPOINTMENTS} element={<ProtectedPage allowedRoles={ADMIN_DOCTOR_RECEPTIONIST}><AppointmentsPage /></ProtectedPage>} />

          {/* Prescriptions - Using the main PrescriptionsPage (works for both doctor and pharmacist) */}
          <Route path={ROUTES.PRESCRIPTIONS} element={<ProtectedPage allowedRoles={ADMIN_DOCTOR_PHARMACIST}><PrescriptionsPage /></ProtectedPage>} />

          <Route path={ROUTES.BILLING} element={<ProtectedPage allowedRoles={ADMIN_BILLING}><BillingPage /></ProtectedPage>} />
          <Route path={ROUTES.INVENTORY} element={<ProtectedPage allowedRoles={ADMIN_PHARMACIST}><InventoryPage /></ProtectedPage>} />
          <Route path={ROUTES.REPORTS} element={<ProtectedPage allowedRoles={ALL_ROLES}><ReportsPage /></ProtectedPage>} />
          <Route path={ROUTES.STAFF} element={<ProtectedPage allowedRoles={ADMIN_ONLY}><StaffPage /></ProtectedPage>} />
          <Route path={ROUTES.SETTINGS} element={<ProtectedPage allowedRoles={ALL_ROLES}><SettingsPage /></ProtectedPage>} />
          <Route path={ROUTES.PROFILE} element={<ProtectedPage allowedRoles={ALL_ROLES}><ProfilePage /></ProtectedPage>} />
          <Route path={ROUTES.CONTACT_MESSAGES} element={<ProtectedPage allowedRoles={ADMIN_ONLY}><ContactMessages /></ProtectedPage>} />

          {/* ===== DOCTOR SPECIFIC ROUTES ===== */}
          <Route path="/doctor/dashboard" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorDashboard /></ProtectedPage>} />
          <Route path="/doctor/schedule" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorSchedule /></ProtectedPage>} />
          <Route path="/doctor/patients" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorPatients /></ProtectedPage>} />

          {/* Doctor Prescriptions - Redirect to main prescriptions page (since files are deleted) */}
          <Route path="/doctor/prescriptions" element={<Navigate to="/dashboard/prescriptions" replace />} />
          <Route path="/doctor/prescriptions/new" element={<Navigate to="/dashboard/prescriptions" replace />} />
          <Route path="/doctor/prescriptions/:id" element={<Navigate to="/dashboard/prescriptions" replace />} />

          <Route path="/doctor/reports" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorReports /></ProtectedPage>} />
          <Route path="/doctor/settings" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorSettings /></ProtectedPage>} />
          <Route path="/doctor/appointments" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorAppointments /></ProtectedPage>} />
          <Route path="/doctor/appointments/new" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorAppointmentNew /></ProtectedPage>} />
          <Route path="/doctor/appointments/:id" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorAppointmentDetail /></ProtectedPage>} />
          <Route path="/doctor/medications" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorMedications /></ProtectedPage>} />
          <Route path="/doctor/vitals" element={<ProtectedPage allowedRoles={DOCTOR_ONLY}><DoctorVitals /></ProtectedPage>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}