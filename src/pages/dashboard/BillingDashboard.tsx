import { DollarSign, FileText, CreditCard, AlertCircle, Receipt, CheckCircle, Clock, TrendingUp, Users, ArrowUpRight } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';

const RECENT_INVOICES = [
  { id: 'INV-2024001', patient: 'Ahmed Raza', amount: 'PKR 15,500', status: 'Paid', date: 'Today' },
  { id: 'INV-2024002', patient: 'Fatima Malik', amount: 'PKR 8,200', status: 'Pending', date: 'Today' },
  { id: 'INV-2024003', patient: 'Hassan Sheikh', amount: 'PKR 22,000', status: 'Pending', date: 'Yesterday' },
  { id: 'INV-2024004', patient: 'Zara Hussain', amount: 'PKR 45,800', status: 'Paid', date: 'Yesterday' },
  { id: 'INV-2024005', patient: 'Bilal Chaudhry', amount: 'PKR 12,300', status: 'Overdue', date: '3 days ago' },
];

const PENDING_PAYMENTS = [
  { patient: 'Fatima Malik', amount: 'PKR 8,200', due: 'Today', method: 'Cash' },
  { patient: 'Hassan Sheikh', amount: 'PKR 22,000', due: 'Tomorrow', method: 'Insurance' },
  { patient: 'Imran Ali', amount: 'PKR 6,500', due: 'In 2 days', method: 'Card' },
];

const STATS = [
  { label: 'Total Revenue (MTD)', value: 'PKR 2.4M', trend: '+18%', up: true, icon: DollarSign, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Pending Invoices', value: '23', icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Collected Today', value: 'PKR 185K', icon: CheckCircle, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: 'Outstanding', value: 'PKR 450K', icon: AlertCircle, color: 'text-danger-600', bg: 'bg-danger-50' },
];

export default function BillingDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Billing Staff';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{greeting}, {displayName}!</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Receipt size={14} className="text-green-500" />
            Billing Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <FileText size={16} />
            View Reports
          </button>
          <button className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Receipt size={16} />
            New Invoice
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
              {trend && (
                <div className={`flex items-center gap-1 text-xs font-semibold ${up ? 'text-secondary-600' : 'text-danger-600'}`}>
                  <TrendingUp size={14} />
                  {trend}
                </div>
              )}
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
        {/* Recent Invoices */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Recent Invoices</h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700">View all</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Invoice ID', 'Patient', 'Amount', 'Date', 'Status'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {RECENT_INVOICES.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <span className="text-sm font-mono font-medium text-green-700">{inv.id}</span>
                      </td>
                      <td className="px-5 py-3 text-sm font-medium text-slate-800">{inv.patient}</td>
                      <td className="px-5 py-3 text-sm font-semibold text-slate-700">{inv.amount}</td>
                      <td className="px-5 py-3 text-sm text-slate-500">{inv.date}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          inv.status === 'Paid' ? 'bg-secondary-100 text-secondary-700' :
                          inv.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                          'bg-danger-100 text-danger-700'
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Pending Payments */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock size={18} className="text-amber-500" />
              Pending Payments
            </h2>
            <div className="flex flex-col gap-3">
              {PENDING_PAYMENTS.map((payment) => (
                <div key={payment.patient + payment.amount} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Users size={16} className="text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{payment.patient}</p>
                    <p className="text-xs text-slate-500">Due: {payment.due}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-700">{payment.amount}</p>
                    <p className="text-xs text-slate-400">{payment.method}</p>
                  </div>
                  <ArrowUpRight size={16} className="text-slate-400" />
                </div>
              ))}
            </div>
            <button className="w-full mt-4 text-sm text-green-600 font-medium hover:text-green-700">
              View All Pending
            </button>
          </Card>

          <Card className="bg-gradient-to-br from-green-600 to-green-700 border-green-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <CreditCard size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Payment</h3>
              <p className="text-green-100 text-sm leading-relaxed">Process payments quickly with cash, card, or insurance methods.</p>
              <button className="mt-2 bg-white text-green-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-50 transition-colors w-fit">
                Accept Payment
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
            { label: 'New Invoice', icon: Receipt, color: 'bg-green-50 text-green-600 hover:bg-green-100' },
            { label: 'Accept Payment', icon: CreditCard, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
            { label: 'View Reports', icon: FileText, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100' },
            { label: 'Pending Bills', icon: AlertCircle, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100' },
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
