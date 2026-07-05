import { Users, UserCheck, Building2, DollarSign, TrendingUp, TrendingDown, Activity, Shield, Settings, BarChart3, UserCog, Database, Bell } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS } from '../../constants';

const STATS = [
  { label: 'Total Users', value: '2,847', trend: '+15%', up: true, icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: 'Active Staff', value: '156', trend: '+8%', up: true, icon: UserCheck, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Departments', value: '12', trend: '0', up: true, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Revenue (MTD)', value: 'PKR 45.2M', trend: '+22%', up: true, icon: DollarSign, color: 'text-purple-600', bg: 'bg-purple-50' },
];

const RECENT_USERS = [
  { name: 'Dr. Ayesha Khan', role: 'Doctor', status: 'Active', joined: '2 hours ago' },
  { name: 'Fatima Malik', role: 'Receptionist', status: 'Pending', joined: '5 hours ago' },
  { name: 'Hassan Sheikh', role: 'Patient', status: 'Active', joined: '1 day ago' },
  { name: 'Dr. Usman Ali', role: 'Doctor', status: 'Active', joined: '2 days ago' },
];

const SYSTEM_STATUS = [
  { name: 'Database Server', status: 'Operational', color: 'text-secondary-600 bg-secondary-50' },
  { name: 'Auth Service', status: 'Operational', color: 'text-secondary-600 bg-secondary-50' },
  { name: 'Backup System', status: 'Running', color: 'text-primary-600 bg-primary-50' },
  { name: 'Email Service', status: 'Operational', color: 'text-secondary-600 bg-secondary-50' },
];

export default function AdminDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Admin';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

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
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Settings size={16} />
            Settings
          </button>
          <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <UserCog size={16} />
            Add Staff
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {STATS.map(({ label, value, trend, up, icon: Icon, color, bg }) => (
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
        {/* Recent Users */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Recent User Registrations</h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700">View all</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Name', 'Role', 'Status', 'Joined'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {RECENT_USERS.map((user) => (
                    <tr key={user.name} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="text-purple-700 text-xs font-bold">{user.name[0]}</span>
                          </div>
                          <span className="text-sm font-medium text-slate-800">{user.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">{user.role}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${user.status === 'Active' ? 'bg-secondary-100 text-secondary-700' : 'bg-amber-100 text-amber-700'}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-500">{user.joined}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* System Status */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Database size={18} className="text-slate-500" />
              System Status
            </h2>
            <div className="flex flex-col gap-3">
              {SYSTEM_STATUS.map(({ name, status, color }) => (
                <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <span className="text-sm text-slate-700">{name}</span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${color}`}>{status}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-purple-600 to-purple-700 border-purple-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <BarChart3 size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">System Analytics</h3>
              <p className="text-purple-100 text-sm leading-relaxed">View detailed reports on user activity, system performance, and resource usage.</p>
              <button className="mt-2 bg-white/20 hover:bg-white/30 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors w-fit">
                View Reports
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Manage Staff', icon: UserCog, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100' },
            { label: 'System Settings', icon: Settings, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100' },
            { label: 'View Reports', icon: BarChart3, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
            { label: 'Notifications', icon: Bell, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
          ].map(({ label, icon: Icon, color }) => (
            <button key={label} className={`flex flex-col items-center gap-2 p-4 rounded-card transition-colors ${color}`}>
              <Icon size={22} />
              <span className="text-xs font-medium text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
