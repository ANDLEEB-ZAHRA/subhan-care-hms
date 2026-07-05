import { Calendar, Users, FileText, Clock, Stethoscope, TrendingUp, CheckCircle, User, Activity, AlertCircle } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';

const TODAY_APPOINTMENTS = [
  { patient: 'Ahmed Raza', time: '09:00 AM', type: 'Checkup', status: 'Completed', duration: '30 min' },
  { patient: 'Fatima Malik', time: '10:30 AM', type: 'Follow-up', status: 'In Progress', duration: '20 min' },
  { patient: 'Hassan Sheikh', time: '11:00 AM', type: 'Consultation', status: 'Scheduled', duration: '45 min' },
  { patient: 'Zara Hussain', time: '02:00 PM', type: 'Lab Review', status: 'Scheduled', duration: '30 min' },
  { patient: 'Bilal Chaudhry', time: '03:30 PM', type: 'Checkup', status: 'Scheduled', duration: '30 min' },
];

const RECENT_PATIENTS = [
  { name: 'Ahmed Raza', condition: 'Hypertension', lastVisit: 'Today', avatar: 'A' },
  { name: 'Sara Khan', condition: 'Diabetes Type 2', lastVisit: 'Yesterday', avatar: 'S' },
  { name: 'Imran Ali', condition: 'Asthma', lastVisit: '3 days ago', avatar: 'I' },
];

const STATS = [
  { label: "Today's Appointments", value: '8', icon: Calendar, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: 'Total Patients', value: '324', icon: Users, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Prescriptions Today', value: '12', icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Consultation Hours', value: '6.5h', icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' },
];

export default function DoctorDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Doctor';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{greeting}, Dr. {displayName.replace('Dr. ', '').replace('Dr ', '')}!</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Stethoscope size={14} className="text-primary-500" />
            Doctor Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Calendar size={16} />
            View Schedule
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
              <TrendingUp size={14} className="text-secondary-500" />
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
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700">View all</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Patient', 'Time', 'Type', 'Status', 'Duration'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {TODAY_APPOINTMENTS.map((apt) => (
                    <tr key={apt.patient + apt.time} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <User size={14} className="text-primary-600" />
                          </div>
                          <span className="text-sm font-medium text-slate-800">{apt.patient}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600 font-medium">{apt.time}</td>
                      <td className="px-5 py-3 text-sm text-slate-600">{apt.type}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          apt.status === 'Completed' ? 'bg-secondary-100 text-secondary-700' :
                          apt.status === 'In Progress' ? 'bg-primary-100 text-primary-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {apt.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-500">{apt.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Recent Patients */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4">Recent Patients</h2>
            <div className="flex flex-col gap-3">
              {RECENT_PATIENTS.map((patient) => (
                <div key={patient.name} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                  <div className="w-10 h-10 bg-secondary-100 rounded-full flex items-center justify-center">
                    <span className="text-secondary-700 text-sm font-bold">{patient.avatar}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{patient.name}</p>
                    <p className="text-xs text-slate-500">{patient.condition}</p>
                  </div>
                  <span className="text-xs text-slate-400">{patient.lastVisit}</span>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 text-sm text-primary-600 font-medium hover:text-primary-700">
              View All Patients
            </button>
          </Card>

          <Card className="bg-gradient-to-br from-primary-600 to-primary-700 border-primary-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <FileText size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Prescription</h3>
              <p className="text-primary-100 text-sm leading-relaxed">Create and send prescriptions directly to patients and pharmacy.</p>
              <button className="mt-2 bg-white text-primary-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors w-fit">
                New Prescription
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Alerts */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <AlertCircle size={18} className="text-amber-500" />
          Patient Alerts
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { patient: 'Ahmed Raza', alert: 'Blood pressure reading requires attention', type: 'warning' },
            { patient: 'Sara Khan', alert: 'Due for HbA1c test', type: 'info' },
            { patient: 'Imran Ali', alert: 'Medication refill needed', type: 'warning' },
          ].map((item, idx) => (
            <div key={idx} className={`p-4 rounded-lg border ${item.type === 'warning' ? 'bg-amber-50 border-amber-200' : 'bg-primary-50 border-primary-200'}`}>
              <p className="text-sm font-medium text-slate-800">{item.patient}</p>
              <p className="text-xs text-slate-600 mt-1">{item.alert}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Write Prescription', icon: FileText, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
            { label: 'View Schedule', icon: Calendar, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100' },
            { label: 'Patient Records', icon: Users, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
            { label: 'Lab Results', icon: Activity, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100' },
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
