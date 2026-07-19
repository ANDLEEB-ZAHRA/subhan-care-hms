// src/pages/dashboard/BillingDashboard.tsx

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, FileText, AlertCircle, Receipt, CheckCircle, Clock, TrendingUp, Loader2, Users, RefreshCw } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { getInvoices } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import type { Invoice } from '../../types';

export default function BillingDashboard() {
  const { profile, user } = useAuth();
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Billing Staff';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    pendingAmount: 0,
    collectedToday: 0,
    outstandingAmount: 0,
  });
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
      const today = new Date().toISOString().split('T')[0];

      const [allInvoices, pendingInvoices] = await Promise.all([
        getInvoices({ limit: 50 }),
        getInvoices({ status: 'pending' }),
      ]);

      const allInvoiceData = allInvoices || [];
      const pendingInvoiceData = pendingInvoices || [];

      setInvoices(allInvoiceData.slice(0, 10));

      const totalRevenue = allInvoiceData
        .filter(inv => inv.payment_status === 'paid')
        .reduce((sum, inv) => sum + (inv.paid_amount || 0), 0);

      const pendingAmount = pendingInvoiceData
        .reduce((sum, inv) => sum + (inv.grand_total - (inv.paid_amount || 0)), 0);

      const partialInvoices = allInvoiceData.filter(inv => inv.payment_status === 'partial');
      const outstandingFromPartial = partialInvoices
        .reduce((sum, inv) => sum + (inv.grand_total - (inv.paid_amount || 0)), 0);

      const collectedToday = allInvoiceData
        .filter(inv => inv.updated_at?.startsWith(today) && inv.payment_status !== 'pending')
        .reduce((sum, inv) => sum + (inv.paid_amount || 0), 0);

      setStats({
        totalRevenue,
        pendingAmount,
        collectedToday,
        outstandingAmount: pendingAmount + outstandingFromPartial,
      });
    } catch (err: any) {
      const handled = handleApiError(err, 'BillingDashboard');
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
  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-green-600 animate-spin" />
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
      label: 'Total Revenue (MTD)',
      value: `PKR ${stats.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: 'text-secondary-600',
      bg: 'bg-secondary-50',
    },
    {
      label: 'Pending Invoices',
      value: invoices.filter(i => i.payment_status === 'pending').length.toString(),
      icon: FileText,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Collected Today',
      value: `PKR ${stats.collectedToday.toLocaleString()}`,
      icon: CheckCircle,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
    },
    {
      label: 'Outstanding',
      value: `PKR ${stats.outstandingAmount.toLocaleString()}`,
      icon: AlertCircle,
      color: 'text-danger-600',
      bg: 'bg-danger-50',
    },
  ];

  const pendingPayments = invoices.filter(i => i.payment_status === 'pending' || i.payment_status === 'partial');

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
            to="/dashboard/billing"
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Receipt size={16} />
            New Invoice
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
              {label === 'Total Revenue (MTD)' && (
                <div className="flex items-center gap-1 text-xs font-semibold text-secondary-600">
                  <TrendingUp size={14} />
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
              <Link to="/dashboard/billing" className="text-sm text-primary-600 font-medium hover:text-primary-700">
                View all
              </Link>
            </div>
            {invoices.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Receipt size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No invoices found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Invoice #', 'Patient', 'Amount', 'Status'].map(h => (
                        <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3">
                          <span className="text-sm font-mono font-medium text-green-700">{inv.invoice_number}</span>
                        </td>
                        <td className="px-5 py-3 text-sm font-medium text-slate-800">{inv.patient?.full_name || 'Patient'}</td>
                        <td className="px-5 py-3 text-sm font-semibold text-slate-700">
                          PKR {inv.grand_total.toLocaleString()}
                          {inv.payment_status === 'partial' && (
                            <span className="ml-2 text-xs text-slate-500">
                              (Paid: {inv.paid_amount.toLocaleString()})
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${inv.payment_status === 'paid' ? 'bg-secondary-100 text-secondary-700' :
                              inv.payment_status === 'partial' ? 'bg-primary-100 text-primary-700' :
                                inv.payment_status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                  'bg-danger-100 text-danger-700'
                            }`}>
                            {inv.payment_status}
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

        {/* Right Column */}
        <div className="flex flex-col gap-5">
          {/* Pending Payments */}
          <Card>
            <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock size={18} className="text-amber-500" />
              Pending Payments
            </h2>
            {pendingPayments.length === 0 ? (
              <div className="text-center py-4">
                <CheckCircle size={24} className="mx-auto text-slate-300 mb-2" />
                <p className="text-slate-500 text-sm">No pending payments</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {pendingPayments.slice(0, 5).map((inv) => {
                  const due = inv.grand_total - (inv.paid_amount || 0);
                  return (
                    <div key={inv.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                        <Users size={16} className="text-green-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-800">{inv.patient?.full_name || 'Patient'}</p>
                        <p className="text-xs text-slate-500">{inv.invoice_number}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-700">PKR {due.toLocaleString()}</p>
                        <p className="text-xs text-slate-400">
                          {inv.payment_status === 'partial' ? 'Partial' : 'Pending'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <Link to="/dashboard/billing" className="w-full mt-4 block text-center text-sm text-green-600 font-medium hover:text-green-700">
              View All Pending
            </Link>
          </Card>

          {/* Quick Payment Card */}
          <Card className="bg-gradient-to-br from-green-600 to-green-700 border-green-500">
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <DollarSign size={20} className="text-white" />
              </div>
              <h3 className="font-semibold text-white text-lg">Quick Payment</h3>
              <p className="text-green-100 text-sm leading-relaxed">Process payments quickly with cash, card, or insurance methods.</p>
              <Link
                to="/dashboard/billing"
                className="mt-2 bg-white text-green-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-50 transition-colors w-fit"
              >
                Accept Payment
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
            { label: 'New Invoice', icon: Receipt, color: 'bg-green-50 text-green-600 hover:bg-green-100', link: '/dashboard/billing' },
            { label: 'View Invoices', icon: FileText, color: 'bg-primary-50 text-primary-600 hover:bg-primary-100', link: '/dashboard/billing' },
            { label: 'Pending Bills', icon: AlertCircle, color: 'bg-amber-50 text-amber-600 hover:bg-amber-100', link: '/dashboard/billing' },
            { label: 'Reports', icon: TrendingUp, color: 'bg-slate-50 text-slate-600 hover:bg-slate-100', link: '/dashboard/reports' },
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