// src/pages/dashboard/PharmacistDashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, FileText, AlertTriangle, Pill, CheckCircle, TrendingDown, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { getPrescriptions, getInventory } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import { supabase } from '../../services/supabase';
import type { Prescription } from '../../types';

// Define LowStockItem interface locally
interface LowStockItem {
  id: string;
  name: string;
  quantity: number;
  reorder_level: number;
  unit: string;
  type: string;
  category: string | null;
  sku: string | null;
  expiry_date: string | null;
}

export default function PharmacistDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Pharmacist';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [pendingPrescriptions, setPendingPrescriptions] = useState<Prescription[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [inventoryStats, setInventoryStats] = useState({ total: 0, medications: 0 });
  const [dispensedToday, setDispensedToday] = useState(0);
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
      // Get pending prescriptions
      try {
        const prescriptionsData = await getPrescriptions({ isDispensed: false });
        setPendingPrescriptions(prescriptionsData || []);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchPendingPrescriptions');
        if (!handled) {
          console.error('Error fetching pending prescriptions:', err);
        }
        setPendingPrescriptions([]);
      }

      // Get low stock items using direct supabase query
      try {
        const { data, error: lowStockError } = await supabase
          .rpc('get_low_stock_items');

        if (lowStockError) {
          const handled = handleApiError(lowStockError, 'fetchLowStockItems');
          if (!handled) {
            console.error('Error fetching low stock items:', lowStockError);
          }
          setLowStockItems([]);
        } else {
          setLowStockItems(data as LowStockItem[] || []);
        }
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchLowStockItems');
        if (!handled) {
          console.error('Error fetching low stock items:', err);
        }
        setLowStockItems([]);
      }

      // Get inventory stats
      try {
        const inventory = await getInventory({ isActive: true });
        setInventoryStats({
          total: inventory?.length || 0,
          medications: (inventory?.filter((item: any) => item.type === 'medication') || []).length,
        });
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchInventoryStats');
        if (!handled) {
          console.error('Error fetching inventory stats:', err);
        }
        setInventoryStats({ total: 0, medications: 0 });
      }

      // Get dispensed today
      const today = new Date().toISOString().split('T')[0];
      try {
        const dispensedData = await getPrescriptions({ isDispensed: true });
        const todayDispensed = (dispensedData || []).filter((p: any) =>
          p.dispensed_at && p.dispensed_at.startsWith(today)
        ).length;
        setDispensedToday(todayDispensed);
      } catch (err: any) {
        const handled = handleApiError(err, 'fetchDispensedToday');
        if (!handled) {
          console.error('Error fetching dispensed today:', err);
        }
        setDispensedToday(0);
      }
    } catch (err: any) {
      const handled = handleApiError(err, 'PharmacistDashboard');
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
          <Loader2 size={32} className="text-orange-600 animate-spin" />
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

  const statsCards = [
    {
      label: 'Pending Prescriptions',
      value: pendingPrescriptions.length.toString(),
      icon: FileText,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
    },
    {
      label: 'Dispensed Today',
      value: dispensedToday.toString(),
      icon: CheckCircle,
      color: 'text-secondary-600',
      bg: 'bg-secondary-50',
    },
    {
      label: 'Low Stock Items',
      value: lowStockItems.length.toString(),
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Total Medicines',
      value: inventoryStats.medications.toString(),
      icon: Pill,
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
            <Pill size={14} className="text-orange-500" />
            Pharmacist Dashboard &mdash; {new Date().toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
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
            to="/dashboard/inventory"
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Package size={16} />
            Inventory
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
              {label === 'Low Stock Items' && parseInt(value) > 0 && (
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

      {/* Low Stock Alert Banner */}
      {lowStockItems.length > 0 && (
        <div className="bg-danger-50 border border-danger-200 rounded-lg p-4 flex items-start gap-3">
          <div className="w-10 h-10 bg-danger-100 rounded-lg flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-danger-600" />
          </div>
          <div>
            <p className="font-medium text-danger-800">Low Stock Alert</p>
            <p className="text-sm text-danger-700">{lowStockItems.length} items below reorder level</p>
            <Link to="/dashboard/inventory" className="text-xs text-danger-600 hover:text-danger-700 font-medium mt-1 inline-block">
              View Inventory
            </Link>
          </div>
        </div>
      )}

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pending Prescriptions */}
        <div className="lg:col-span-2">
          <Card padding="none">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Pending Prescriptions</h2>
              <Link to="/dashboard/prescriptions" className="text-sm text-primary-600 font-medium hover:text-primary-700">
                View all
              </Link>
            </div>
            {pendingPrescriptions.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <CheckCircle size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No pending prescriptions</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Rx ID', 'Patient', 'Doctor', 'Medications', 'Created'].map((h) => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {pendingPrescriptions.slice(0, 8).map((rx) => (
                      <tr key={rx.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3">
                          <span className="text-sm font-mono font-medium text-orange-700">RX-{rx.id.slice(0, 8)}</span>
                        </td>
                        <td className="px-5 py-3 text-sm font-medium text-slate-800">
                          {rx.patient?.full_name || 'Patient'}
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">
                          {rx.doctor?.full_name || 'Doctor'}
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-600">
                          {Array.isArray(rx.medications) ? rx.medications.length : 0} items
                        </td>
                        <td className="px-5 py-3 text-sm text-slate-500">
                          {new Date(rx.created_at).toLocaleDateString()}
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
          {/* Stock Alerts */}
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              Stock Alerts
            </h2>
            {lowStockItems.length === 0 ? (
              <div className="text-center py-4">
                <Package size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">All items well stocked</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {lowStockItems.slice(0, 5).map((item) => {
                  const stockPercent = item.reorder_level > 0
                    ? Math.min((item.quantity / item.reorder_level) * 100, 100)
                    : 0;
                  const isCritical = stockPercent < 50;

                  return (
                    <div key={item.id} className={`p-3 rounded-lg border ${isCritical ? 'bg-danger-50 border-danger-200' : 'bg-amber-50 border-amber-200'}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-800">{item.name}</p>
                        {isCritical && (
                          <span className="text-xs font-semibold text-danger-600">CRITICAL</span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>Stock: {item.quantity} {item.unit}</span>
                        <span>Min: {item.reorder_level}</span>
                      </div>
                      <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isCritical ? 'bg-danger-500' : 'bg-amber-500'}`}
                          style={{ width: `${stockPercent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <Link to="/dashboard/inventory" className="w-full mt-4 block text-center text-sm text-orange-600 font-medium hover:text-orange-700">
              View Full Inventory
            </Link>
          </Card>

          {/* Quick Dispense Card */}
          <Card className="bg-gradient-to-br from-orange-600 to-orange-700 border-orange-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Pill size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Dispense</h3>
              <p className="text-orange-100 text-sm leading-relaxed">Process prescriptions quickly by verifying and dispensing medications.</p>
              <Link
                to="/dashboard/prescriptions"
                className="mt-2 bg-white text-orange-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors w-fit"
              >
                View Queue
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Dispense Medicine', icon: CheckCircle, color: 'bg-orange-50 text-orange-600 hover:bg-orange-100', link: '/dashboard/prescriptions' },
            { label: 'Manage Inventory', icon: Package, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100', link: '/dashboard/inventory' },
            { label: 'View Prescriptions', icon: FileText, color: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100', link: '/dashboard/prescriptions' },
            { label: 'Stock Alerts', icon: AlertTriangle, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100', link: '/dashboard/inventory' },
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