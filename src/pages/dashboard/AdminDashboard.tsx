// src/pages/dashboard/AdminDashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Calendar,
  TrendingUp,
  Shield,
  Settings,
  UserCog,
  Package,
  FileText,
  AlertCircle,
  Clock,
  Loader2,
  Pill,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardStats, getStaff, getTodayAppointments, getAppointments } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import type { DashboardStats, Appointment } from '../../types';

interface StaffMember {
  id: string;
  full_name: string | null;
  role: string;
  staff_id: string | null;
  created_at?: string;
}

interface PrescriptionStats {
  total: number;
  pending: number;
  dispensed: number;
  today: number;
}

interface RecentPrescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  diagnosis: string | null;
  medications: any[];
  is_dispensed: boolean;
  created_at: string;
  patient: {
    id: string;
    full_name: string | null;
    mrn: string | null;
  } | null;
  doctor: {
    id: string;
    full_name: string | null;
    specialization: string | null;
  } | null;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  pharmacist: 'Pharmacist',
  billing_staff: 'Billing Staff',
};

export default function AdminDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Admin';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentStaff, setRecentStaff] = useState<StaffMember[]>([]);
  const [todayAppointmentsData, setTodayAppointmentsData] = useState<Appointment[]>([]);
  const [recentPrescriptions, setRecentPrescriptions] = useState<RecentPrescription[]>([]);
  const [appointmentsForChart, setAppointmentsForChart] = useState<Appointment[]>([]);
  const [prescriptionStats, setPrescriptionStats] = useState<PrescriptionStats>({
    total: 0,
    pending: 0,
    dispensed: 0,
    today: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch all data
  const fetchData = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const today = new Date().toISOString().split('T')[0];

      // Fetch dashboard stats
      try {
        const statsData = await getDashboardStats();
        setStats(statsData);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchDashboardStats');
        if (!handled) {
          console.error('Error fetching stats:', err);
        }
      }

      // Fetch staff
      try {
        const staffData = await getStaff();
        setRecentStaff((staffData || []).slice(0, 5));
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchStaff');
        if (!handled) {
          console.error('Error fetching staff:', err);
        }
      }

      // Fetch today's appointments
      try {
        const appointmentsData = await getTodayAppointments(5);
        setTodayAppointmentsData(appointmentsData || []);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchTodayAppointments');
        if (!handled) {
          console.error('Error fetching today appointments:', err);
        }
      }

      // Fetch all appointments for today for the chart
      try {
        const allAppointmentsData = await getAppointments({ date: today });
        setAppointmentsForChart(allAppointmentsData || []);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchAppointmentsForChart');
        if (!handled) {
          console.error('Error fetching chart appointments:', err);
        }
      }

      // Fetch prescriptions with proper relations
      try {
        const { data: prescriptionsData, error: prescriptionsError } = await supabase
          .from('prescriptions')
          .select(`
            id,
            is_dispensed,
            notes,
            created_at,
            dispensed_at,
            medications,
            diagnosis,
            patient_id,
            doctor_id
          `)
          .order('created_at', { ascending: false });

        if (prescriptionsError) {
          const handled = handleApiError(prescriptionsError, 'fetchPrescriptions');
          if (!handled) {
            throw prescriptionsError;
          }
        }

        const rxData = prescriptionsData || [];

        // Calculate prescription stats
        const todayStr = new Date().toISOString().split('T')[0];
        let pending = 0;
        let dispensed = 0;
        let todayCount = 0;

        rxData.forEach((p: any) => {
          const isDispensed = p.is_dispensed === true;
          if (isDispensed) {
            dispensed++;
          } else {
            pending++;
          }
          if (p.created_at?.startsWith(todayStr)) {
            todayCount++;
          }
        });

        setPrescriptionStats({
          total: rxData.length,
          pending,
          dispensed,
          today: todayCount,
        });

        // Get recent prescriptions (limit to 5)
        const recentRx = rxData.slice(0, 5);

        // Fetch patient names for recent prescriptions
        const patientIds = recentRx.map((p: any) => p.patient_id).filter(Boolean);
        let patientsMap = new Map();
        if (patientIds.length > 0) {
          const { data: patients, error: patientsError } = await supabase
            .from('patients')
            .select('id, full_name, mrn')
            .in('id', patientIds);

          if (patientsError) {
            const handled = handleApiError(patientsError, 'fetchPatientsForPrescriptions');
            if (!handled) {
              console.error('Error fetching patients:', patientsError);
            }
          } else if (patients) {
            patients.forEach((p: any) => patientsMap.set(p.id, p));
          }
        }

        // Fetch doctor names with profiles
        const doctorIds = recentRx.map((p: any) => p.doctor_id).filter(Boolean);
        let doctorsMap = new Map();
        if (doctorIds.length > 0) {
          const { data: doctors, error: doctorsError } = await supabase
            .from('doctors')
            .select('id, profile_id, specialization')
            .in('id', doctorIds);

          if (doctorsError) {
            const handled = handleApiError(doctorsError, 'fetchDoctorsForPrescriptions');
            if (!handled) {
              console.error('Error fetching doctors:', doctorsError);
            }
          } else if (doctors) {
            const profileIds = doctors.map((d: any) => d.profile_id).filter(Boolean);
            let profilesMap = new Map();

            if (profileIds.length > 0) {
              const { data: profiles, error: profilesError } = await supabase
                .from('profiles')
                .select('id, full_name')
                .in('id', profileIds);

              if (profilesError) {
                const handled = handleApiError(profilesError, 'fetchProfilesForPrescriptions');
                if (!handled) {
                  console.error('Error fetching profiles:', profilesError);
                }
              } else if (profiles) {
                profiles.forEach((p: any) => profilesMap.set(p.id, p));
              }
            }

            doctors.forEach((d: any) => {
              doctorsMap.set(d.id, {
                ...d,
                full_name: d.profile_id ? profilesMap.get(d.profile_id)?.full_name || 'Unknown' : 'Unknown'
              });
            });
          }
        }

        // Transform prescriptions with patient and doctor data
        const transformedRx: RecentPrescription[] = recentRx.map((p: any) => ({
          ...p,
          patient: patientsMap.get(p.patient_id) || null,
          doctor: doctorsMap.get(p.doctor_id) || null,
          medications: p.medications || [],
          diagnosis: p.diagnosis || 'No diagnosis'
        }));

        setRecentPrescriptions(transformedRx);

      } catch (err: any) {
        const handled = handleApiError(err, 'fetchPrescriptionsData');
        if (!handled) {
          console.error('Error in prescription fetching:', err);
        }
      }

    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      const handled = handleApiError(err, 'AdminDashboard');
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

  // Prepare chart data
  const statusChart = ['scheduled', 'confirmed', 'completed', 'cancelled'].map(s => ({
    name: s.charAt(0).toUpperCase() + s.slice(1),
    count: appointmentsForChart.filter(a => a.status === s).length,
  }));

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state - Show error page when error occurs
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

  const statsCards = [
    {
      label: 'Total Patients',
      value: stats?.totalPatients ?? 0,
      subValue: `${stats?.activePatients ?? 0} active`,
      icon: Users,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
      path: '/dashboard/patients',
    },
    {
      label: 'Doctors Available',
      value: stats?.availableDoctors ?? 0,
      subValue: `of ${stats?.totalDoctors ?? 0} total`,
      icon: UserCheck,
      color: 'text-secondary-600',
      bg: 'bg-secondary-50',
      path: '/dashboard/doctors',
    },
    {
      label: "Today's Appointments",
      value: stats?.todayAppointments ?? 0,
      subValue: 'scheduled',
      icon: Calendar,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      path: '/dashboard/appointments',
    },
    {
      label: 'Prescriptions',
      value: prescriptionStats.total,
      subValue: `${prescriptionStats.pending} pending`,
      icon: Pill,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      path: '/dashboard/prescriptions',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{greeting}, {displayName}!</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Shield size={14} className="text-purple-500" />
            Administrator Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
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
            to="/dashboard/staff"
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <UserCog size={16} />
            Manage Staff
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statsCards.map(({ label, value, subValue, icon: Icon, color, bg, path }) => (
          <Link key={label} to={path}>
            <Card className="flex flex-col gap-4 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
                  <Icon size={20} className={color} />
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-secondary-600">
                  <TrendingUp size={14} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
                <p className="text-sm text-slate-500 mt-0.5">{label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{subValue}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Prescription Stats Cards */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Pill size={20} className="text-primary-600" />
          Prescriptions Overview
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Pending', value: prescriptionStats.pending, icon: Clock, color: 'bg-amber-100 text-amber-600' },
            { label: 'Dispensed', value: prescriptionStats.dispensed, icon: CheckCircle, color: 'bg-green-100 text-green-600' },
            { label: "Today's", value: prescriptionStats.today, icon: Calendar, color: 'bg-blue-100 text-blue-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-800">{value}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Alert Cards */}
      {(stats?.pendingPrescriptions ?? 0) > 0 || (stats?.lowStockItems ?? 0) > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(stats?.pendingPrescriptions ?? 0) > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center shrink-0">
                <FileText size={20} className="text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-amber-800">Pending Prescriptions</p>
                <p className="text-sm text-amber-700">{stats?.pendingPrescriptions} prescriptions awaiting dispensing</p>
                <Link to="/dashboard/prescriptions" className="text-xs text-amber-600 hover:text-amber-700 font-medium mt-1 inline-block">
                  View Prescriptions
                </Link>
              </div>
            </div>
          )}
          {(stats?.lowStockItems ?? 0) > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                <Package size={20} className="text-red-600" />
              </div>
              <div>
                <p className="font-medium text-red-800">Low Stock Alert</p>
                <p className="text-sm text-red-700">{stats?.lowStockItems} items below reorder level</p>
                <Link to="/dashboard/inventory" className="text-xs text-red-600 hover:text-red-700 font-medium mt-1 inline-block">
                  View Inventory
                </Link>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Content Grid with Graph */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Staff - 2 columns */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Recent Staff Registrations</h2>
              <Link to="/dashboard/staff" className="text-sm text-primary-600 font-medium hover:text-primary-700">
                View all
              </Link>
            </div>
            {recentStaff.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Users size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No staff registrations yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Name', 'Role', 'Staff ID', 'Status'].map((h) => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {recentStaff.map((staff) => (
                      <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                              <span className="text-primary-700 text-xs font-bold">
                                {(staff.full_name || 'U')[0].toUpperCase()}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-slate-800">
                              {staff.full_name || 'Unknown'}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">
                          {ROLE_LABELS[staff.role] || staff.role}
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-500 font-mono">
                          {staff.staff_id || '-'}
                        </td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-secondary-100 text-secondary-700">
                            Active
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

        {/* Right Column - Today's Appointments */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock size={18} className="text-slate-500" />
              Today's Appointments
            </h2>
            {todayAppointmentsData.length === 0 ? (
              <p className="text-slate-500 text-sm">No appointments scheduled for today</p>
            ) : (
              <div className="flex flex-col gap-3">
                {todayAppointmentsData.map((apt) => (
                  <div key={apt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{apt.patient?.full_name || 'Patient'}</p>
                      <p className="text-xs text-slate-500">{apt.doctor?.full_name || 'Doctor'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-700">{apt.start_time?.slice(0, 5)}</p>
                      <span className={`text-xs px-2 py-0.5 rounded ${apt.status === 'confirmed' ? 'bg-secondary-100 text-secondary-700' : 'bg-amber-100 text-amber-700'}`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link
              to="/dashboard/appointments"
              className="mt-4 block text-center text-sm text-primary-600 font-medium hover:text-primary-700"
            >
              View all appointments
            </Link>
          </Card>
        </div>
      </div>

      {/* Graph Section - Full Width */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <h2 className="text-base font-semibold text-slate-800 mb-4">Today's Appointments by Status</h2>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: 12
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Prescriptions - Full Width */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            <FileText size={18} className="text-primary-500" />
            Recent Prescriptions
          </h2>
          <Link
            to="/dashboard/prescriptions"
            className="text-sm text-primary-600 font-medium hover:text-primary-700"
          >
            View all prescriptions
          </Link>
        </div>
        {recentPrescriptions.length === 0 ? (
          <div className="text-center py-8">
            <Pill size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-500 text-sm">No prescriptions yet</p>
            <Link
              to="/dashboard/prescriptions"
              className="text-xs text-primary-600 hover:text-primary-700 font-medium mt-2 inline-block"
            >
              Create your first prescription
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentPrescriptions.map((rx) => (
              <div key={rx.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-slate-800">{rx.patient?.full_name || 'Unknown Patient'}</p>
                  <p className="text-xs text-slate-500">{rx.doctor?.full_name || 'Unknown Doctor'}</p>
                  <p className="text-xs text-slate-400 truncate max-w-[120px]">{rx.diagnosis || 'No diagnosis'}</p>
                </div>
                <div className="text-right">
                  <span className={`text-xs px-2 py-0.5 rounded ${rx.is_dispensed === true ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                    {rx.is_dispensed === true ? 'Dispensed' : 'Pending'}
                  </span>
                  <p className="text-xs text-slate-400 mt-1">
                    {rx.medications?.length || 0} items
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { label: 'Add Patient', icon: Users, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100', link: '/dashboard/patients' },
            { label: 'New Appointment', icon: Calendar, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100', link: '/dashboard/appointments' },
            { label: 'New Prescription', icon: Pill, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100', link: '/dashboard/prescriptions' },
            { label: 'Manage Staff', icon: UserCog, color: 'bg-teal-50 text-teal-600 hover:bg-teal-100', link: '/dashboard/staff' },
            { label: 'Inventory', icon: Package, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100', link: '/dashboard/inventory' },
            { label: 'Settings', icon: Settings, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100', link: '/dashboard/settings' },
          ].map(({ label, icon: Icon, color, link }) => (
            <Link
              key={label}
              to={link}
              className={`flex flex-col items-center gap-2 p-4 rounded-card transition-colors ${color}`}
            >
              <Icon size={22} />
              <span className="text-xs font-medium text-center leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}