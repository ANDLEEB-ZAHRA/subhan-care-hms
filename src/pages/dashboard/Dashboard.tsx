// src/pages/dashboard/Dashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  Receipt,
  Package,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertCircle,
  UserPlus,
  Activity,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS } from '../../constants';
import { getDashboardStats, getTodayAppointments, getAppointments } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import type { DashboardStats, Appointment } from '../../types';

interface AppointmentWithDetails extends Appointment {
  patient_name?: string;
  doctor_name?: string;
  doctor_specialization?: string;
}

export default function Dashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const roleLabel = profile?.role ? ROLE_LABELS[profile.role] : '';

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayAppointments, setTodayAppointments] = useState<AppointmentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const hour = now.getHours();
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
      // Fetch dashboard stats
      const statsData = await getDashboardStats();
      setStats(statsData);

      // Fetch today's appointments with patient and doctor details
      const appointments = await getTodayAppointments(10);

      // Transform appointments to include patient and doctor names
      const transformedAppointments: AppointmentWithDetails[] = appointments.map(apt => ({
        ...apt,
        patient_name: apt.patient?.full_name || 'Unknown',
        doctor_name: apt.doctor?.full_name || 'Unknown',
        doctor_specialization: apt.doctor?.specialization || '',
      }));

      setTodayAppointments(transformedAppointments);
    } catch (err: any) {
      const handled = handleApiError(err, 'Dashboard');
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

  // Status color helper
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'bg-blue-100 text-blue-700',
      confirmed: 'bg-green-100 text-green-700',
      in_progress: 'bg-amber-100 text-amber-700',
      completed: 'bg-slate-100 text-slate-700',
      cancelled: 'bg-red-100 text-red-700',
      no_show: 'bg-slate-200 text-slate-500',
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  // Format time
  const formatTime = (timeStr: string) => {
    if (!timeStr) return 'N/A';
    try {
      const [hours, minutes] = timeStr.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${hour12}:${minutes} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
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

  // Build stat cards with real data
  const statCards = [
    {
      label: 'Total Patients',
      value: stats?.totalPatients?.toLocaleString() ?? '0',
      trend: `${stats?.activePatients ?? 0} active`,
      up: true,
      icon: Users,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
      link: '/dashboard/patients',
    },
    {
      label: "Today's Appointments",
      value: stats?.todayAppointments?.toString() ?? '0',
      trend: 'scheduled',
      up: true,
      icon: Calendar,
      color: 'text-secondary-600',
      bg: 'bg-secondary-50',
      link: '/dashboard/appointments',
    },
    {
      label: 'Total Revenue',
      value: `PKR ${(stats?.totalRevenue ?? 0).toLocaleString()}`,
      trend: `${stats?.pendingInvoices ?? 0} pending`,
      up: true,
      icon: Receipt,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      link: '/dashboard/billing',
    },
    {
      label: 'Low Stock Items',
      value: stats?.lowStockItems?.toString() ?? '0',
      trend: 'need attention',
      up: false,
      icon: Package,
      color: 'text-danger-600',
      bg: 'bg-danger-50',
      link: '/dashboard/inventory',
    },
  ];

  // Alerts based on real data
  const alerts = [];

  if ((stats?.lowStockItems ?? 0) > 0) {
    alerts.push({
      type: 'warning',
      message: `${stats?.lowStockItems} inventory items are running low`,
      icon: AlertCircle,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border-amber-200',
      link: '/dashboard/inventory',
    });
  }

  if ((stats?.pendingPrescriptions ?? 0) > 0) {
    alerts.push({
      type: 'info',
      message: `${stats?.pendingPrescriptions} prescriptions pending dispensing`,
      icon: Clock,
      color: 'text-primary-600',
      bg: 'bg-primary-50 border-primary-200',
      link: '/dashboard/prescriptions',
    });
  }

  if ((stats?.pendingInvoices ?? 0) > 0) {
    alerts.push({
      type: 'warning',
      message: `${stats?.pendingInvoices} invoices pending payment`,
      icon: AlertCircle,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border-amber-200',
      link: '/dashboard/billing',
    });
  }

  // If no alerts, show a success message
  if (alerts.length === 0) {
    alerts.push({
      type: 'success',
      message: 'All systems are running smoothly!',
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50 border-green-200',
      link: '#',
    });
  }

  // Quick actions with navigation
  const quickActions = [
    { label: 'Register Patient', icon: UserPlus, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100', link: '/dashboard/patients' },
    { label: 'Book Appointment', icon: Calendar, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100', link: '/dashboard/appointments' },
    { label: 'New Invoice', icon: Receipt, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100', link: '/dashboard/billing' },
    { label: 'Update Inventory', icon: Package, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100', link: '/dashboard/inventory' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {greeting}, {displayName}!
          </h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Activity size={14} className="text-primary-500" />
            {roleLabel} Dashboard &mdash; {now.toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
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
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-green-700 text-sm font-medium">System Online</span>
          </div>
        </div>
      </div>

      {/* Alerts */}
      <div className="flex flex-col gap-2">
        {alerts.map(({ message, icon: Icon, color, bg, link }) => (
          link && link !== '#' ? (
            <Link key={message} to={link} className={`flex items-center gap-3 px-4 py-3 rounded-card border text-sm ${bg} hover:shadow-md transition-shadow`}>
              <Icon size={16} className={color} />
              <span className="text-slate-700">{message}</span>
            </Link>
          ) : (
            <div key={message} className={`flex items-center gap-3 px-4 py-3 rounded-card border text-sm ${bg}`}>
              <Icon size={16} className={color} />
              <span className="text-slate-700">{message}</span>
            </div>
          )
        ))}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map(({ label, value, trend, up, icon: Icon, color, bg, link }) => (
          <Link key={label} to={link}>
            <Card className="flex flex-col gap-4 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
                  <Icon size={20} className={color} />
                </div>
                <div className={`flex items-center gap-1 text-xs font-semibold ${up ? 'text-secondary-600' : 'text-danger-600'}`}>
                  {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {trend}
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
                <p className="text-sm text-slate-500 mt-0.5">{label}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Appointments */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Today's Appointments</h2>
              <Link to="/dashboard/appointments" className="text-sm text-primary-600 font-medium hover:text-primary-700 transition-colors">
                View all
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
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Patient</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Doctor</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Time</th>
                      <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {todayAppointments.slice(0, 5).map((apt) => (
                      <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                              <span className="text-primary-700 text-xs font-bold">
                                {(apt.patient_name || 'U')[0]}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-slate-800">{apt.patient_name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div>
                            <span className="text-sm text-slate-600">{apt.doctor_name}</span>
                            {apt.doctor_specialization && (
                              <p className="text-xs text-slate-400">{apt.doctor_specialization}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">
                          {formatTime(apt.start_time)}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                            {apt.status?.charAt(0).toUpperCase() + apt.status?.slice(1) || 'Unknown'}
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

        {/* Quick Actions + Stats */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map(({ label, icon: Icon, color, link }) => (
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

          <Card className="bg-gradient-to-br from-primary-600 to-primary-700 border-primary-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Activity size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">System Overview</h3>
              <div className="space-y-2 text-primary-100 text-sm">
                <div className="flex justify-between">
                  <span>Total Doctors</span>
                  <span className="text-white font-medium">{stats?.totalDoctors ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Available Doctors</span>
                  <span className="text-white font-medium">{stats?.availableDoctors ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Today's Appointments</span>
                  <span className="text-white font-medium">{stats?.todayAppointments ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pending Prescriptions</span>
                  <span className="text-white font-medium">{stats?.pendingPrescriptions ?? 0}</span>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-white/20">
                <p className="text-primary-200 text-xs">Last updated: {new Date().toLocaleTimeString()}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}