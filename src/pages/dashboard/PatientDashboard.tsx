import { Calendar, FileText, Activity, CreditCard, User, Bell, Download, Clock, Pill, ChevronRight, Heart, ClipboardList } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';

const UPCOMING_APPOINTMENTS = [
  { doctor: 'Dr. Ayesha Khan', specialty: 'Cardiology', date: 'Tomorrow, 10:00 AM', type: 'Follow-up', status: 'Confirmed' },
  { doctor: 'Dr. Usman Ali', specialty: 'General Medicine', date: 'Jul 15, 02:30 PM', type: 'Checkup', status: 'Pending' },
];

const RECENT_PRESCRIPTIONS = [
  { id: 'RX-2847', doctor: 'Dr. Ayesha Khan', date: 'Jul 3, 2024', medicines: 3, status: 'Active' },
  { id: 'RX-2834', doctor: 'Dr. Usman Ali', date: 'Jun 28, 2024', medicines: 2, status: 'Completed' },
];

const MEDICAL_HISTORY = [
  { condition: 'Hypertension', diagnosed: '2022', doctor: 'Dr. Ayesha Khan', status: 'Ongoing' },
  { condition: 'Seasonal Flu', diagnosed: 'Mar 2024', doctor: 'Dr. Usman Ali', status: 'Resolved' },
];

const RECENT_BILLS = [
  { id: 'INV-2024001', amount: 'PKR 15,500', date: 'Jul 3, 2024', status: 'Paid' },
  { id: 'INV-2024002', amount: 'PKR 8,200', date: 'Jul 5, 2024', status: 'Pending' },
];

export default function PatientDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Patient';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-secondary-600 to-secondary-700 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{greeting}, {displayName}!</h1>
              <p className="text-secondary-100 text-sm mt-1">
                Your health journey at a glance
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Download size={16} />
              Download Records
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
          <div className="bg-white/10 rounded-xl p-4">
            <Calendar size={20} className="text-secondary-200 mb-2" />
            <p className="text-2xl font-bold text-white">2</p>
            <p className="text-secondary-200 text-xs">Upcoming Appointments</p>
          </div>
          <div className="bg-white/10 rounded-xl p-4">
            <FileText size={20} className="text-secondary-200 mb-2" />
            <p className="text-2xl font-bold text-white">5</p>
            <p className="text-secondary-200 text-xs">Prescriptions</p>
          </div>
          <div className="bg-white/10 rounded-xl p-4">
            <CreditCard size={20} className="text-secondary-200 mb-2" />
            <p className="text-2xl font-bold text-white">3</p>
            <p className="text-secondary-200 text-xs">Lab Reports</p>
          </div>
          <div className="bg-white/10 rounded-xl p-4">
            <Heart size={20} className="text-secondary-200 mb-2" />
            <p className="text-2xl font-bold text-white">Good</p>
            <p className="text-secondary-200 text-xs">Health Status</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Upcoming Appointments */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Calendar size={18} className="text-primary-600" />
                Upcoming Appointments
              </h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                View all <ChevronRight size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {UPCOMING_APPOINTMENTS.map((apt, idx) => (
                <div key={idx} className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                    <User size={20} className="text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">{apt.doctor}</p>
                    <p className="text-sm text-slate-500">{apt.specialty} - {apt.type}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock size={12} className="text-slate-400" />
                      <span className="text-xs text-slate-500">{apt.date}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${apt.status === 'Confirmed' ? 'bg-secondary-100 text-secondary-700' : 'bg-amber-100 text-amber-700'}`}>
                    {apt.status}
                  </span>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-xl transition-colors">
              <Calendar size={18} />
              Book New Appointment
            </button>
          </Card>

          {/* Prescriptions */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Pill size={18} className="text-purple-600" />
                My Prescriptions
              </h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                View all <ChevronRight size={14} />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2">Rx ID</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2">Doctor</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2">Medicines</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {RECENT_PRESCRIPTIONS.map((rx) => (
                    <tr key={rx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 text-sm font-mono text-purple-700">{rx.id}</td>
                      <td className="py-3 text-sm text-slate-700">{rx.doctor}</td>
                      <td className="py-3 text-sm text-slate-500">{rx.medicines} items</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${rx.status === 'Active' ? 'bg-secondary-100 text-secondary-700' : 'bg-slate-100 text-slate-600'}`}>
                          {rx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Medical History */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <ClipboardList size={18} className="text-amber-600" />
                Medical History
              </h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                View full history <ChevronRight size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {MEDICAL_HISTORY.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl">
                  <div>
                    <p className="font-medium text-slate-800">{item.condition}</p>
                    <p className="text-sm text-slate-500">Diagnosed: {item.diagnosed} by {item.doctor}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${item.status === 'Ongoing' ? 'bg-amber-100 text-amber-700' : 'bg-secondary-100 text-secondary-700'}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {/* Quick Actions */}
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Book Appointment', icon: Calendar, color: 'bg-primary-50 text-primary-600' },
                { label: 'View Lab Reports', icon: Activity, color: 'bg-purple-50 text-purple-600' },
                { label: 'Pay Bills', icon: CreditCard, color: 'bg-amber-50 text-amber-600' },
                { label: 'Update Profile', icon: User, color: 'bg-slate-50 text-slate-600' },
              ].map(({ label, icon: Icon, color }) => (
                <button key={label} className={`flex items-center gap-3 p-3 rounded-xl transition-colors hover:opacity-80 ${color}`}>
                  <Icon size={20} />
                  <span className="font-medium text-sm">{label}</span>
                  <ChevronRight size={16} className="ml-auto opacity-50" />
                </button>
              ))}
            </div>
          </Card>

          {/* Recent Bills */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <CreditCard size={18} className="text-green-600" />
                Recent Bills
              </h2>
            </div>
            <div className="flex flex-col gap-3">
              {RECENT_BILLS.map((bill) => (
                <div key={bill.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div>
                    <p className="text-sm font-mono text-green-700">{bill.id}</p>
                    <p className="text-xs text-slate-500">{bill.date}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-800">{bill.amount}</p>
                    <span className={`text-xs font-medium ${bill.status === 'Paid' ? 'text-secondary-600' : 'text-amber-600'}`}>
                      {bill.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 text-sm text-primary-600 font-medium hover:text-primary-700">
              View All Bills
            </button>
          </Card>

          {/* Notifications */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Bell size={18} className="text-slate-500" />
                Notifications
              </h2>
              <span className="bg-danger-100 text-danger-700 text-xs font-bold px-2 py-0.5 rounded-full">3 new</span>
            </div>
            <div className="flex flex-col gap-3">
              {[
                { text: 'Appointment reminder: Tomorrow at 10 AM', time: '2h ago', type: 'appointment' },
                { text: 'Lab results available for review', time: '1d ago', type: 'lab' },
                { text: 'Prescription refill needed', time: '2d ago', type: 'prescription' },
              ].map((notif, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${notif.type === 'appointment' ? 'bg-primary-100' : notif.type === 'lab' ? 'bg-purple-100' : 'bg-amber-100'}`}>
                    {notif.type === 'appointment' ? <Calendar size={14} className="text-primary-600" /> :
                     notif.type === 'lab' ? <Activity size={14} className="text-purple-600" /> :
                     <Pill size={14} className="text-amber-600" />}
                  </div>
                  <div>
                    <p className="text-sm text-slate-700">{notif.text}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{notif.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
