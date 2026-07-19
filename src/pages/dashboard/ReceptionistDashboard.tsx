// src/pages/dashboard/ReceptionistDashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, UserPlus, Clock, CheckCircle, AlertCircle, ClipboardList, Loader2, RefreshCw } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { getAppointments, getPatients, getDoctors } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import type { Appointment, Patient, Doctor } from '../../types';

export default function ReceptionistDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Receptionist';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [recentPatients, setRecentPatients] = useState<Patient[]>([]);
  const [availableDoctors, setAvailableDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch data with error handling
  const fetchData = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const today = new Date().toISOString().split('T')[0];

      const [appointmentsData, patientsData, doctorsData] = await Promise.all([
        getAppointments({ date: today }),
        getPatients({ isActive: true, limit: 10 }),
        getDoctors({ isAvailable: true }),
      ]);

      setTodayAppointments(appointmentsData || []);
      setRecentPatients(patientsData.data || []);
      setAvailableDoctors(doctorsData || []);
    } catch (err: any) {
      const handled = handleApiError(err, 'ReceptionistDashboard');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle refresh
  const handleRefresh = () => {
    fetchData(false);
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-teal-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading dashboard...</p>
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

  const waitingPatients = todayAppointments.filter(a => a.status === 'scheduled' || a.status === 'confirmed');
  const completedCount = todayAppointments.filter(a => a.status === 'completed').length;

  const statsCards = [
    {
      label: "Today's Appointments",
      value: todayAppointments.length.toString(),
      icon: Calendar,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
    },
    {
      label: 'Patients Waiting',
      value: waitingPatients.length.toString(),
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Available Doctors',
      value: availableDoctors.length.toString(),
      icon: Users,
      color: 'text-secondary-600',
      bg: 'bg-secondary-50',
    },
    {
      label: 'Completed',
      value: completedCount.toString(),
      icon: CheckCircle,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{greeting}, {displayName}!</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <ClipboardList size={14} className="text-teal-500" />
            Receptionist Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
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
            to="/dashboard/patients"
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <UserPlus size={16} />
            Register Patient
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statsCards.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon size={20} className={color} />
              </div>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{value}</p>
              <p className="text-sm text-slate-500 mt-0.5">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's Appointments */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Today's Appointments</h2>
              <Link
                to="/dashboard/appointments"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors"
              >
                <Calendar size={14} />
                New Booking
              </Link>
            </div>
            {todayAppointments.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Calendar size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No appointments scheduled for today</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Patient', 'Doctor', 'Time', 'Status'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {todayAppointments.slice(0, 8).map((apt) => (
                      <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                              <span className="text-teal-700 text-xs font-bold">{(apt.patient?.full_name || 'P')[0]}</span>
                            </div>
                            <span className="text-sm font-medium text-slate-800">{apt.patient?.full_name || 'Patient'}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">{apt.doctor?.full_name || 'Doctor'}</td>
                        <td className="px-5 py-3 text-sm text-slate-600 font-medium">{apt.start_time?.slice(0, 5)}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${apt.status === 'completed' ? 'bg-secondary-100 text-secondary-700' :
                              apt.status === 'in_progress' ? 'bg-primary-100 text-primary-700' :
                                apt.status === 'confirmed' ? 'bg-teal-100 text-teal-700' :
                                  'bg-slate-100 text-slate-700'
                            }`}>
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-5">
          {/* Waiting Queue */}
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Users size={18} className="text-amber-500" />
              Waiting Queue
            </h2>
            {waitingPatients.length === 0 ? (
              <div className="text-center py-4">
                <CheckCircle size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No patients waiting</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {waitingPatients.slice(0, 5).map((apt, idx) => (
                  <div key={apt.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-10 h-10 bg-white border rounded-lg flex items-center justify-center">
                      <span className="text-sm font-bold text-teal-600">#{idx + 1}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-800">{apt.patient?.full_name || 'Patient'}</p>
                      <p className="text-xs text-slate-500">{apt.start_time?.slice(0, 5)} - {apt.doctor?.full_name}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link to="/dashboard/appointments" className="w-full mt-4 block text-center text-sm text-teal-600 font-medium hover:text-teal-700">
              Manage Appointments
            </Link>
          </Card>

          {/* Recent Registrations */}
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4">Recent Registrations</h2>
            {recentPatients.length === 0 ? (
              <div className="text-center py-4">
                <UserPlus size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No recent patients</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {recentPatients.slice(0, 4).map((patient) => (
                  <div key={patient.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                      <span className="text-teal-700 text-xs font-bold">{patient.full_name[0]}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-800">{patient.full_name}</p>
                      <p className="text-xs text-slate-500">{patient.mrn}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Register Patient', icon: UserPlus, color: 'bg-teal-50 text-teal-600 hover:bg-teal-100', link: '/dashboard/patients' },
            { label: 'Book Appointment', icon: Calendar, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100', link: '/dashboard/appointments' },
            { label: 'View Patients', icon: Users, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100', link: '/dashboard/patients' },
            { label: 'View Doctors', icon: Users, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100', link: '/dashboard/doctors' },
          ].map(({ label, icon: Icon, color, link }) => (
            <Link key={label} to={link} className={`flex flex-col items-center gap-2 p-4 rounded-card transition-colors ${color}`}>
              <Icon size={22} />
              <span className="text-xs font-medium text-center leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}