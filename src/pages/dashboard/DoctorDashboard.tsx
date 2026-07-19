// src/pages/dashboard/DoctorDashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar, Users, ClipboardList, CheckCircle,
  Stethoscope, FileText,
  Microscope, AlertCircle, Loader2, RefreshCw,
} from 'lucide-react';
import { getDoctorByProfileId, getAppointments, getPrescriptions, getPrescriptionsCount } from '../../services/hospitalService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { handleApiError } from '../../services/apiErrorHandler';
import Card from '../../components/Card';
import Button from '../../components/Button';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';
import type { Appointment, Prescription } from '../../types';

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const getStatusConfig = (status: string) => {
    const statusMap: Record<string, { variant: string; label: string }> = {
      scheduled: { variant: 'bg-blue-100 text-blue-700', label: 'Scheduled' },
      confirmed: { variant: 'bg-green-100 text-green-700', label: 'Confirmed' },
      completed: { variant: 'bg-primary-100 text-primary-700', label: 'Completed' },
      cancelled: { variant: 'bg-red-100 text-red-700', label: 'Cancelled' },
      pending: { variant: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
      in_progress: { variant: 'bg-purple-100 text-purple-700', label: 'In Progress' },
      follow_up: { variant: 'bg-blue-100 text-blue-700', label: 'Follow Up' },
    };
    return statusMap[status] || statusMap.scheduled;
  };

  const config = getStatusConfig(status);
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${config.variant}`}>
      {config.label}
    </span>
  );
}

// Format time function
const formatTime = (dateStr: string | undefined) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleTimeString('en-PK', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'N/A';
  }
};

// Format date function
const formatDate = (dateStr: string | undefined) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-PK', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return 'N/A';
  }
};

export default function DoctorDashboard() {
  const { toasts, addToast, removeToast } = useToast();
  const { profile, user } = useAuth();
  const [doctorData, setDoctorData] = useState<any>(null);
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
    pendingPrescriptions: 0,
    completedToday: 0
  });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [recentPatients, setRecentPatients] = useState<any[]>([]);
  const [pendingRx, setPendingRx] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Doctor';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // Fetch data with error handling
  const fetchData = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      if (!profile?.id) {
        throw new Error('Profile not found. Please log in again.');
      }

      const doc = await getDoctorByProfileId(profile!.id);
      if (!doc) {
        throw new Error('Doctor profile not found. Contact administrator.');
      }

      setDoctorData(doc);

      const today = new Date().toISOString().split('T')[0];

      // Get ALL appointments for this doctor (not just today)
      let allAppointmentsData: Appointment[] = [];
      try {
        allAppointmentsData = await getAppointments({ doctorId: doc.id });
        setAllAppointments(allAppointmentsData);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchAllAppointments');
        if (!handled) {
          console.error('Error fetching all appointments:', err);
        }
        allAppointmentsData = [];
      }

      // Get today's appointments
      let todayAppointmentsData: Appointment[] = [];
      try {
        todayAppointmentsData = await getAppointments({ doctorId: doc.id, date: today });
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchTodayAppointments');
        if (!handled) {
          console.error('Error fetching today appointments:', err);
        }
        todayAppointmentsData = [];
      }

      // Get pending prescriptions
      let pendingCount = 0;
      let prescriptionsData: Prescription[] = [];
      try {
        prescriptionsData = await getPrescriptions({
          doctorId: doc.id,
          isDispensed: false
        });
        pendingCount = prescriptionsData?.length || 0;
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchPrescriptions');
        if (!handled) {
          console.error('Error fetching prescriptions:', err);
        }
        try {
          const count = await getPrescriptionsCount(doc.id);
          pendingCount = count || 0;
        } catch (err2: any) {
          const handled2 = handleApiError(err2, 'fetchPrescriptionsCount');
          if (!handled2) {
            console.error('Error fetching prescriptions count:', err2);
          }
          pendingCount = 0;
        }
        prescriptionsData = [];
      }

      // Calculate stats
      const todayAppointments = todayAppointmentsData?.length || 0;
      const completedToday = todayAppointmentsData?.filter(a => a.status === 'completed').length || 0;

      // Get ALL unique patients from all appointments (not just today)
      const uniquePatients = new Map();
      allAppointmentsData.forEach(apt => {
        if (apt.patient && apt.patient.id && !uniquePatients.has(apt.patient.id)) {
          // Get last visit date for this patient
          const lastVisit = apt.appointment_date ? formatDate(apt.appointment_date) : 'N/A';
          uniquePatients.set(apt.patient.id, {
            ...apt.patient,
            lastVisit,
            lastAppointment: apt,
          });
        }
      });
      const totalPatients = uniquePatients.size;

      // Get recent patients (all patients, sorted by last visit)
      const recentPatientsList = Array.from(uniquePatients.values())
        .sort((a, b) => {
          const dateA = a.lastAppointment?.appointment_date || '';
          const dateB = b.lastAppointment?.appointment_date || '';
          return dateB.localeCompare(dateA);
        })
        .slice(0, 5);

      setRecentPatients(recentPatientsList);

      setStats({
        todayAppointments,
        totalPatients,
        pendingPrescriptions: pendingCount,
        completedToday
      });

      setAppointments(todayAppointmentsData?.slice(0, 6) || []);
      setPendingRx(prescriptionsData?.slice(0, 5) || []);

    } catch (err: any) {
      const handled = handleApiError(err, 'DoctorDashboard');
      if (!handled) {
        const errorMsg = getErrorMessage(err, 'Failed to load dashboard');
        setError(errorMsg);
        addToast('error', errorMsg);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [profile?.id]);

  // Handle refresh
  const handleRefresh = () => {
    fetchData(false);
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-6 p-8">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
            Something Went Wrong
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {error}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              icon={<RefreshCw size={16} />}
              onClick={handleRefresh}
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = '/dashboard'}
            >
              Go to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const doctorLinks = {
    dashboard: '/doctor/dashboard',
    schedule: '/doctor/schedule',
    patients: '/doctor/patients',
    prescriptions: '/doctor/prescriptions',
    prescriptionsNew: '/doctor/prescriptions/new',
    prescriptionDetail: (id: string) => `/doctor/prescriptions/${id}`,
    reports: '/doctor/reports',
    settings: '/doctor/settings',
    appointments: '/doctor/appointments',
    appointmentsNew: '/doctor/appointments/new',
    appointmentDetail: (id: string) => `/doctor/appointments/${id}`,
    medications: '/doctor/medications',
    vitals: '/doctor/vitals',
  };

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {greeting}, Dr. {displayName.replace(/^(Dr\.?\s*)/i, '').trim()}!
          </h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Stethoscope size={14} className="text-primary-500" />
            {doctorData?.specialization || 'General Physician'} &mdash;
            {new Date().toLocaleDateString('en-PK', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
          {doctorData?.license_number && (
            <p className="text-xs text-slate-400 mt-1">
              License: {doctorData.license_number}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <Link
            to={doctorLinks.appointments}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Calendar size={16} />
            View Schedule
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Calendar, title: "Today's Appts", value: stats.todayAppointments, color: 'bg-primary-600' },
          { icon: Users, title: 'My Patients', value: stats.totalPatients, color: 'bg-secondary-600' },
          { icon: ClipboardList, title: 'Pending Rx', value: stats.pendingPrescriptions, color: 'bg-yellow-600' },
          { icon: CheckCircle, title: 'Completed Today', value: stats.completedToday, color: 'bg-green-600' },
        ].map(({ icon: Icon, title, value, color }) => (
          <Card key={title} className="flex items-start gap-4 hover:shadow-md transition-shadow">
            <div className={`p-3 rounded-xl ${color} shrink-0`}>
              <Icon size={20} className="text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{title}</p>
              <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule - Takes 2 columns */}
        <div className="lg:col-span-2">
          <Card padding="lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-800">Today's Schedule</h2>
              <Link to={doctorLinks.appointments} className="text-sm text-primary-600 font-medium hover:text-primary-700">
                View all
              </Link>
            </div>
            {appointments.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No appointments today</p>
            ) : (
              <div className="space-y-3">
                {appointments.map(a => (
                  <Link
                    key={a.id}
                    to={doctorLinks.appointmentDetail(a.id)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors dark:bg-slate-700/30 dark:hover:bg-slate-700/50"
                  >
                    <span className="text-xs font-bold text-primary-600 w-14 shrink-0">
                      {formatTime(a.start_time)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {a.patient?.full_name || 'Unknown Patient'}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {a.type?.replace('_', ' ') || 'General'}
                      </p>
                    </div>
                    <StatusBadge status={a.status || 'scheduled'} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Recent Patients - Takes 1 column */}
        <div>
          <Card padding="lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <Users size={18} className="text-secondary-500" />
                My Patients
              </h2>
              <Link to={doctorLinks.patients} className="text-sm text-primary-600 font-medium hover:text-primary-700">
                View all
              </Link>
            </div>
            {recentPatients.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No patients assigned</p>
            ) : (
              <div className="space-y-3">
                {recentPatients.map((patient, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <div className="w-10 h-10 bg-secondary-100 rounded-full flex items-center justify-center">
                      <span className="text-secondary-700 text-sm font-bold">
                        {patient.full_name?.[0] || 'P'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {patient.full_name || 'Unknown Patient'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Last visit: {patient.lastVisit || 'N/A'}
                      </p>
                    </div>
                    <Link to={`/doctor/appointments/new?patientId=${patient.id}`}>
                      <button className="text-primary-600 hover:text-primary-700 text-xs font-medium">
                        Book
                      </button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to={doctorLinks.prescriptionsNew} className="block">
          <Card className="bg-gradient-to-br from-primary-600 to-primary-700 border-primary-500 hover:shadow-lg transition-shadow cursor-pointer text-center">
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <FileText size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-sm">New Prescription</h3>
              <p className="text-primary-100 text-xs">Create & send</p>
            </div>
          </Card>
        </Link>

        <Link to={doctorLinks.patients} className="block">
          <Card className="bg-gradient-to-br from-secondary-600 to-secondary-700 border-secondary-500 hover:shadow-lg transition-shadow cursor-pointer text-center">
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Users size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-sm">My Patients</h3>
              <p className="text-secondary-100 text-xs">View all patients</p>
            </div>
          </Card>
        </Link>

        <Link to={doctorLinks.reports} className="block">
          <Card className="bg-gradient-to-br from-amber-600 to-amber-700 border-amber-500 hover:shadow-lg transition-shadow cursor-pointer text-center">
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Microscope size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-sm">Lab Reports</h3>
              <p className="text-amber-100 text-xs">View results</p>
            </div>
          </Card>
        </Link>

        <Link to={doctorLinks.schedule} className="block">
          <Card className="bg-gradient-to-br from-purple-600 to-purple-700 border-purple-500 hover:shadow-lg transition-shadow cursor-pointer text-center">
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Calendar size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-sm">My Schedule</h3>
              <p className="text-purple-100 text-xs">View appointments</p>
            </div>
          </Card>
        </Link>
      </div>

      {/* Pending Prescriptions */}
      {pendingRx.length > 0 && (
        <Card padding="lg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <ClipboardList size={18} className="text-yellow-500" />
              Pending Prescriptions ({pendingRx.length})
            </h2>
            <Link to={doctorLinks.prescriptions} className="text-sm text-primary-600 font-medium hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingRx.slice(0, 6).map(rx => (
              <Link
                key={rx.id}
                to={doctorLinks.prescriptionDetail(rx.id)}
                className="p-4 bg-yellow-50 rounded-lg border border-yellow-100 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium text-slate-800 truncate">
                    {rx.patient?.full_name || 'Unknown Patient'}
                  </p>
                  <span className="text-xs text-yellow-600 font-medium">Pending</span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {Array.isArray(rx.medications) && rx.medications.length > 0
                    ? `${rx.medications.length} medication${rx.medications.length > 1 ? 's' : ''}`
                    : 'No medications'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {rx.created_at ? new Date(rx.created_at).toLocaleDateString('en-PK', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  }) : 'N/A'}
                </p>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Doctor Info Footer */}
      <Card className="bg-slate-50 border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
              <Stethoscope size={24} className="text-primary-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Dr. {displayName.replace(/^(Dr\.?\s*)/i, '').trim()}
              </p>
              <p className="text-sm text-slate-500">{doctorData?.specialization || 'General Physician'}</p>
              {doctorData?.consultation_fee && doctorData.consultation_fee > 0 && (
                <p className="text-xs text-slate-400">Consultation Fee: PKR {doctorData.consultation_fee}</p>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <Link
              to={doctorLinks.settings}
              className="text-sm text-slate-600 hover:text-primary-600 font-medium"
            >
              Update Profile
            </Link>
            <Link
              to={doctorLinks.schedule}
              className="text-sm text-slate-600 hover:text-primary-600 font-medium"
            >
              Manage Schedule
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}