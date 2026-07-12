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
} from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS } from '../../constants';

const STAT_CARDS = [
  { label: 'Total Patients', value: '1,248', trend: '+12%', up: true, icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: "Today's Appointments", value: '34', trend: '+5%', up: true, icon: Calendar, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Revenue (This Month)', value: 'PKR 2.4M', trend: '+8%', up: true, icon: Receipt, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Low Stock Items', value: '7', trend: '+3', up: false, icon: Package, color: 'text-danger-600', bg: 'bg-danger-50' },
];

const RECENT_APPOINTMENTS = [
  { patient: 'Ahmed Raza', doctor: 'Dr. Ayesha Khan', time: '09:00 AM', status: 'Completed', statusColor: 'bg-secondary-100 text-secondary-700' },
  { patient: 'Fatima Malik', doctor: 'Dr. Usman Ali', time: '10:30 AM', status: 'In Progress', statusColor: 'bg-primary-100 text-primary-700' },
  { patient: 'Hassan Sheikh', doctor: 'Dr. Sara Ahmed', time: '11:00 AM', status: 'Scheduled', statusColor: 'bg-slate-100 text-slate-700' },
  { patient: 'Zara Hussain', doctor: 'Dr. Ayesha Khan', time: '02:00 PM', status: 'Scheduled', statusColor: 'bg-slate-100 text-slate-700' },
  { patient: 'Bilal Chaudhry', doctor: 'Dr. Kamran Mirza', time: '03:30 PM', status: 'Cancelled', statusColor: 'bg-danger-100 text-danger-700' },
];

const QUICK_ACTIONS = [
  { label: 'Register Patient', icon: UserPlus, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
  { label: 'Book Appointment', icon: Calendar, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100' },
  { label: 'New Invoice', icon: Receipt, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
  { label: 'Update Inventory', icon: Package, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100' },
];

const ALERTS = [
  { type: 'warning', message: '7 inventory items are running low', icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  { type: 'info', message: '3 appointments pending confirmation', icon: Clock, color: 'text-primary-600', bg: 'bg-primary-50 border-primary-200' },
  { type: 'success', message: 'Daily backup completed successfully', icon: CheckCircle, color: 'text-secondary-600', bg: 'bg-secondary-50 border-secondary-200' },
];

export default function Dashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const roleLabel = profile?.role ? ROLE_LABELS[profile.role] : '';

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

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
        <div className="flex items-center gap-2 bg-secondary-50 border border-secondary-200 rounded-lg px-3 py-2">
          <div className="w-2 h-2 bg-secondary-500 rounded-full animate-pulse" />
          <span className="text-secondary-700 text-sm font-medium">System Online</span>
        </div>
      </div>

      {/* Alerts */}
      <div className="flex flex-col gap-2">
        {ALERTS.map(({ message, icon: Icon, color, bg }) => (
          <div key={message} className={`flex items-center gap-3 px-4 py-3 rounded-card border text-sm ${bg}`}>
            <Icon size={16} className={color} />
            <span className="text-slate-700">{message}</span>
          </div>
        ))}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {STAT_CARDS.map(({ label, value, trend, up, icon: Icon, color, bg }) => (
          <Card key={label} className="flex flex-col gap-4">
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
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Appointments */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Today's Appointments</h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700 transition-colors">
                View all
              </button>
            </div>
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
                  {RECENT_APPOINTMENTS.map(({ patient, doctor, time, status, statusColor }) => (
                    <tr key={patient + time} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 text-xs font-bold">{patient[0]}</span>
                          </div>
                          <span className="text-sm font-medium text-slate-800">{patient}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">{doctor}</td>
                      <td className="px-5 py-3 text-sm text-slate-600">{time}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Quick Actions + Coming Soon */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {QUICK_ACTIONS.map(({ label, icon: Icon, color }) => (
                <button
                  key={label}
                  className={`flex flex-col items-center gap-2 p-4 rounded-card transition-colors ${color}`}
                >
                  <Icon size={22} />
                  <span className="text-xs font-medium text-center leading-tight">{label}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-primary-600 to-primary-700 border-primary-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Activity size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Sprint 2 Coming</h3>
              <p className="text-primary-100 text-sm leading-relaxed">
                Patient management, doctor scheduling, and appointment booking modules are being built for the next sprint.
              </p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 bg-white/20 rounded-full h-1.5">
                  <div className="bg-white rounded-full h-1.5 w-1/3" />
                </div>
                <span className="text-white text-xs font-medium">33%</span>
              </div>
              <p className="text-primary-200 text-xs">Sprint 1 of 3 complete</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
