import { Calendar, Users, UserPlus, Clock, Phone, Search, CheckCircle, AlertCircle, ClipboardList, UserCheck } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';

const TODAY_APPOINTMENTS = [
  { patient: 'Ahmed Raza', doctor: 'Dr. Ayesha Khan', time: '09:00 AM', status: 'Completed', type: 'Checkup' },
  { patient: 'Fatima Malik', doctor: 'Dr. Usman Ali', time: '10:30 AM', status: 'In Progress', type: 'Follow-up' },
  { patient: 'Hassan Sheikh', doctor: 'Dr. Sara Ahmed', time: '11:00 AM', status: 'Waiting', type: 'Consultation' },
  { patient: 'Zara Hussain', doctor: 'Dr. Ayesha Khan', time: '02:00 PM', status: 'Scheduled', type: 'Lab Review' },
  { patient: 'Bilal Chaudhry', doctor: 'Dr. Kamran Mirza', time: '03:30 PM', status: 'Scheduled', type: 'Checkup' },
];

const WAITING_QUEUE = [
  { name: 'Hassan Sheikh', token: 'A-012', waitTime: '15 min', priority: 'Normal' },
  { name: 'Amina Tariq', token: 'A-013', waitTime: '25 min', priority: 'Normal' },
  { name: 'Kamran Shah', token: 'A-014', waitTime: '35 min', priority: 'Urgent' },
];

const STATS = [
  { label: "Today's Appointments", value: '34', icon: Calendar, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: 'Patients Waiting', value: '5', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'New Registrations', value: '12', icon: UserPlus, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Completed', value: '28', icon: CheckCircle, color: 'text-purple-600', bg: 'bg-purple-50' },
];

export default function ReceptionistDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Receptionist';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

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
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Search size={16} />
            Find Patient
          </button>
          <button className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <UserPlus size={16} />
            Register Patient
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {STATS.map(({ label, value, icon: Icon, color, bg }) => (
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
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors">
                  <Calendar size={14} />
                  New Booking
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Patient', 'Doctor', 'Time', 'Type', 'Status'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {TODAY_APPOINTMENTS.map((apt) => (
                    <tr key={apt.patient + apt.time} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                            <span className="text-teal-700 text-xs font-bold">{apt.patient[0]}</span>
                          </div>
                          <span className="text-sm font-medium text-slate-800">{apt.patient}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">{apt.doctor}</td>
                      <td className="px-5 py-3 text-sm text-slate-600 font-medium">{apt.time}</td>
                      <td className="px-5 py-3 text-sm text-slate-500">{apt.type}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          apt.status === 'Completed' ? 'bg-secondary-100 text-secondary-700' :
                          apt.status === 'In Progress' ? 'bg-primary-100 text-primary-700' :
                          apt.status === 'Waiting' ? 'bg-amber-100 text-amber-700' :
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
          </Card>
        </div>

        {/* Waiting Queue */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Users size={18} className="text-amber-500" />
              Waiting Queue
            </h2>
            <div className="flex flex-col gap-3">
              {WAITING_QUEUE.map((patient) => (
                <div key={patient.token} className={`flex items-center gap-3 p-3 rounded-lg border ${patient.priority === 'Urgent' ? 'bg-danger-50 border-danger-200' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="w-10 h-10 bg-white border rounded-lg flex items-center justify-center">
                    <span className="text-sm font-bold text-slate-700">{patient.token}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{patient.name}</p>
                    <p className="text-xs text-slate-500">Waiting: {patient.waitTime}</p>
                  </div>
                  {patient.priority === 'Urgent' && (
                    <AlertCircle size={16} className="text-danger-500" />
                  )}
                </div>
              ))}
            </div>
            <button className="w-full mt-4 text-sm text-teal-600 font-medium hover:text-teal-700">
              Manage Queue
            </button>
          </Card>

          <Card className="bg-gradient-to-br from-teal-600 to-teal-700 border-teal-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <UserCheck size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Check-in</h3>
              <p className="text-teal-100 text-sm leading-relaxed">Check in patients quickly by searching their name or ID number.</p>
              <button className="mt-2 bg-white text-teal-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-teal-50 transition-colors w-fit">
                Check In Patient
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Register Patient', icon: UserPlus, color: 'bg-teal-50 text-teal-600 hover:bg-teal-100' },
            { label: 'Book Appointment', icon: Calendar, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
            { label: 'Search Patient', icon: Search, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100' },
            { label: 'Check In', icon: UserCheck, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100' },
            { label: 'Call Patient', icon: Phone, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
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
