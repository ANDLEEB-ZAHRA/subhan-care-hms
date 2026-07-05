import { Package, FileText, AlertTriangle, Pill, CheckCircle, Clock, TrendingDown, ShoppingCart } from 'lucide-react';
import Card from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';

const PENDING_PRESCRIPTIONS = [
  { id: 'RX-2847', patient: 'Ahmed Raza', doctor: 'Dr. Ayesha Khan', items: 3, status: 'Pending', time: '10:30 AM' },
  { id: 'RX-2848', patient: 'Fatima Malik', doctor: 'Dr. Usman Ali', items: 2, status: 'Processing', time: '11:00 AM' },
  { id: 'RX-2849', patient: 'Hassan Sheikh', doctor: 'Dr. Sara Ahmed', items: 1, status: 'Pending', time: '11:30 AM' },
  { id: 'RX-2850', patient: 'Zara Hussain', doctor: 'Dr. Ayesha Khan', items: 4, status: 'Pending', time: '02:00 PM' },
];

const LOW_STOCK = [
  { name: 'Paracetamol 500mg', stock: 45, min: 100, unit: 'tablets', status: 'Low' },
  { name: 'Amoxicillin 250mg', stock: 20, min: 50, unit: 'capsules', status: 'Critical' },
  { name: 'Ibuprofen 400mg', stock: 65, min: 100, unit: 'tablets', status: 'Low' },
  { name: 'Omeprazole 20mg', stock: 30, min: 50, unit: 'capsules', status: 'Low' },
];

const STATS = [
  { label: 'Pending Prescriptions', value: '12', icon: FileText, color: 'text-primary-600', bg: 'bg-primary-50' },
  { label: 'Dispensed Today', value: '34', icon: CheckCircle, color: 'text-secondary-600', bg: 'bg-secondary-50' },
  { label: 'Low Stock Items', value: '7', icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Total Medicines', value: '523', icon: Pill, color: 'text-purple-600', bg: 'bg-purple-50' },
];

export default function PharmacistDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Pharmacist';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{greeting}, {displayName}!</h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            <Pill size={14} className="text-orange-500" />
            Pharmacist Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <ShoppingCart size={16} />
            New Order
          </button>
          <button className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Package size={16} />
            Inventory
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
              {label === 'Low Stock Items' && (
                <TrendingDown size={14} className="text-danger-500" />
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
        {/* Pending Prescriptions */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Pending Prescriptions</h2>
              <button className="text-sm text-primary-600 font-medium hover:text-primary-700">View all</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Rx ID', 'Patient', 'Doctor', 'Items', 'Time', 'Status'].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {PENDING_PRESCRIPTIONS.map((rx) => (
                    <tr key={rx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <span className="text-sm font-mono font-medium text-orange-700">{rx.id}</span>
                      </td>
                      <td className="px-5 py-3 text-sm font-medium text-slate-800">{rx.patient}</td>
                      <td className="px-5 py-3 text-sm text-slate-600">{rx.doctor}</td>
                      <td className="px-5 py-3 text-sm text-slate-600">{rx.items} items</td>
                      <td className="px-5 py-3 text-sm text-slate-500">{rx.time}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          rx.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                          rx.status === 'Processing' ? 'bg-primary-100 text-primary-700' :
                          'bg-secondary-100 text-secondary-700'
                        }`}>
                          {rx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Low Stock Alerts */}
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              Stock Alerts
            </h2>
            <div className="flex flex-col gap-3">
              {LOW_STOCK.map((item) => (
                <div key={item.name} className={`p-3 rounded-lg border ${item.status === 'Critical' ? 'bg-danger-50 border-danger-200' : 'bg-amber-50 border-amber-200'}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-800">{item.name}</p>
                    {item.status === 'Critical' && (
                      <span className="text-xs font-semibold text-danger-600">CRITICAL</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>Stock: {item.stock} {item.unit}</span>
                    <span>Min: {item.min}</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.status === 'Critical' ? 'bg-danger-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min((item.stock / item.min) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 text-sm text-orange-600 font-medium hover:text-orange-700">
              View Full Inventory
            </button>
          </Card>

          <Card className="bg-gradient-to-br from-orange-600 to-orange-700 border-orange-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Pill size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Dispense</h3>
              <p className="text-orange-100 text-sm leading-relaxed">Process prescriptions quickly by scanning or entering Rx ID.</p>
              <button className="mt-2 bg-white text-orange-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors w-fit">
                Dispense Medicine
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
            { label: 'Dispense Medicine', icon: CheckCircle, color: 'bg-orange-50 text-orange-600 hover:bg-orange-100' },
            { label: 'Manage Inventory', icon: Package, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100' },
            { label: 'Stock Request', icon: ShoppingCart, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100' },
            { label: 'View Prescriptions', icon: FileText, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100' },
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
