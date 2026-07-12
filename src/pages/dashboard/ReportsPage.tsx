import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Stethoscope,
  CalendarDays,
  DollarSign,
  Package,
  UserCog,
  Download,
  Printer,
  RefreshCw,
  Loader2,
  FileBarChart,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  UserX,
  Wallet,
  Receipt,
  PackageX,
  AlertCircle,
  Boxes,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { formatCurrency, formatDate } from '../../utils';
import { ROLE_LABELS } from '../../constants';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type ReportType = 'patients' | 'doctors' | 'appointments' | 'revenue' | 'inventory' | 'staff';

interface ReportTab {
  id: ReportType;
  label: string;
  icon: typeof Users;
}

interface SummaryCard {
  label: string;
  value: string | number;
  icon: typeof Users;
  color: string;
  bgColor: string;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const REPORT_TABS: ReportTab[] = [
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'doctors', label: 'Doctors', icon: Stethoscope },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays },
  { id: 'revenue', label: 'Revenue', icon: DollarSign },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'staff', label: 'Staff', icon: UserCog },
];

const APPOINTMENT_STATUS_STYLES: Record<string, string> = {
  scheduled: 'bg-primary-100 text-primary-700',
  confirmed: 'bg-secondary-100 text-secondary-700',
  in_progress: 'bg-warning-100 text-warning-700',
  completed: 'bg-secondary-100 text-secondary-700',
  cancelled: 'bg-danger-100 text-danger-700',
  no_show: 'bg-slate-200 text-slate-700',
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700',
  partial: 'bg-primary-100 text-primary-700',
  paid: 'bg-secondary-100 text-secondary-700',
  refunded: 'bg-slate-200 text-slate-700',
};

const INVENTORY_TYPE_STYLES: Record<string, string> = {
  medication: 'bg-primary-100 text-primary-700',
  supply: 'bg-secondary-100 text-secondary-700',
  equipment: 'bg-warning-100 text-warning-700',
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Generic CSV exporter: builds a CSV string and triggers a download. */
function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
): void {
  const escapeCell = (cell: string | number | null | undefined): string => {
    const value = cell === null || cell === undefined ? '' : String(cell);
    // Escape quotes and wrap in quotes if it contains comma, quote, or newline
    if (/[",\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const csv = [headers, ...rows]
    .map(row => row.map(escapeCell).join(','))
    .join('\n');

  // Prepend BOM so Excel reads UTF-8 correctly
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/** Returns YYYY-MM-DD for a Date offset from today by `days`. */
function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function startOfMonth(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
}

function isExpiringSoon(expiryDate: string | null, withinDays = 30): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate).getTime();
  const now = Date.now();
  const limit = now + withinDays * 24 * 60 * 60 * 1000;
  return expiry > now && expiry <= limit;
}

/* ------------------------------------------------------------------ */
/* Component                                                            */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const { toasts, addToast, removeToast } = useToast();

  const [activeReport, setActiveReport] = useState<ReportType>('patients');
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState<string>(startOfMonth());
  const [dateTo, setDateTo] = useState<string>(isoDateOffset(0));

  // Raw rows keyed by report type so switching tabs is instant after first load
  const [patientsData, setPatientsData] = useState<Record<string, unknown>[]>([]);
  const [doctorsData, setDoctorsData] = useState<Record<string, unknown>[]>([]);
  const [appointmentsData, setAppointmentsData] = useState<Record<string, unknown>[]>([]);
  const [revenueData, setRevenueData] = useState<Record<string, unknown>[]>([]);
  const [inventoryData, setInventoryData] = useState<Record<string, unknown>[]>([]);
  const [staffData, setStaffData] = useState<Record<string, unknown>[]>([]);

  /* --------------------------- Data fetching --------------------------- */

  const fetchPatients = useCallback(async () => {
    const { data, error } = await supabase
      .from('patients')
      .select('mrn, full_name, gender, phone, is_active, created_at');
    if (error) throw error;
    return data ?? [];
  }, []);

  const fetchDoctors = useCallback(async () => {
    const { data, error } = await supabase
      .from('doctors')
      .select('id, specialization, license_number, consultation_fee, is_available, profile:profiles(full_name, staff_id)');
    if (error) throw error;
    return data ?? [];
  }, []);

  const fetchAppointments = useCallback(async () => {
    let query = supabase
      .from('appointments')
      .select('id, appointment_date, start_time, end_time, status, type, patient:patients(full_name, mrn), doctor:doctors(specialization, profile:profiles(full_name))');
    if (dateFrom) query = query.gte('appointment_date', dateFrom);
    if (dateTo) query = query.lte('appointment_date', dateTo);
    query = query.order('appointment_date', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }, [dateFrom, dateTo]);

  const fetchRevenue = useCallback(async () => {
    let query = supabase
      .from('invoices')
      .select('id, invoice_number, total_amount, discount, grand_total, paid_amount, payment_status, created_at, patient:patients(full_name, mrn)');
    if (dateFrom) query = query.gte('created_at', dateFrom);
    if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }, [dateFrom, dateTo]);

  const fetchInventory = useCallback(async () => {
    const { data, error } = await supabase
      .from('inventory')
      .select('*');
    if (error) throw error;
    return data ?? [];
  }, []);

  const fetchStaff = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, staff_id, email_verified, created_at');
    if (error) throw error;
    return data ?? [];
  }, []);

  const loadReport = useCallback(
    async (report: ReportType, silent = false) => {
      if (!silent) setLoading(true);
      try {
        switch (report) {
          case 'patients': {
            const rows = await fetchPatients();
            setPatientsData(rows as Record<string, unknown>[]);
            break;
          }
          case 'doctors': {
            const rows = await fetchDoctors();
            setDoctorsData(rows as Record<string, unknown>[]);
            break;
          }
          case 'appointments': {
            const rows = await fetchAppointments();
            setAppointmentsData(rows as Record<string, unknown>[]);
            break;
          }
          case 'revenue': {
            const rows = await fetchRevenue();
            setRevenueData(rows as Record<string, unknown>[]);
            break;
          }
          case 'inventory': {
            const rows = await fetchInventory();
            setInventoryData(rows as Record<string, unknown>[]);
            break;
          }
          case 'staff': {
            const rows = await fetchStaff();
            setStaffData(rows as Record<string, unknown>[]);
            break;
          }
        }
      } catch (err) {
        addToast('error', err instanceof Error ? err.message : 'Failed to load report data');
      } finally {
        setLoading(false);
      }
    },
    [fetchPatients, fetchDoctors, fetchAppointments, fetchRevenue, fetchInventory, fetchStaff, addToast],
  );

  // Load on mount and whenever the active report (or date range for date-aware reports) changes
  useEffect(() => {
    loadReport(activeReport);
  }, [activeReport, loadReport]);

  /* --------------------------- Derived data --------------------------- */

  const currentRows: Record<string, unknown>[] = useMemo(() => {
    switch (activeReport) {
      case 'patients': return patientsData;
      case 'doctors': return doctorsData;
      case 'appointments': return appointmentsData;
      case 'revenue': return revenueData;
      case 'inventory': return inventoryData;
      case 'staff': return staffData;
    }
  }, [activeReport, patientsData, doctorsData, appointmentsData, revenueData, inventoryData, staffData]);

  const summaryCards: SummaryCard[] = useMemo(() => {
    switch (activeReport) {
      case 'patients': {
        const total = patientsData.length;
        const active = patientsData.filter(p => p.is_active).length;
        const inactive = total - active;
        const monthStart = startOfMonth();
        const newThisMonth = patientsData.filter(p => {
          const created = p.created_at as string | undefined;
          return !!created && created.split('T')[0] >= monthStart;
        }).length;
        return [
          { label: 'Total Patients', value: total, icon: Users, color: 'text-primary-600', bgColor: 'bg-primary-50' },
          { label: 'Active', value: active, icon: UserCheck, color: 'text-secondary-600', bgColor: 'bg-secondary-50' },
          { label: 'Inactive', value: inactive, icon: UserX, color: 'text-slate-600', bgColor: 'bg-slate-100' },
          { label: 'New This Month', value: newThisMonth, icon: TrendingUp, color: 'text-warning-600', bgColor: 'bg-warning-50' },
        ];
      }
      case 'doctors': {
        const total = doctorsData.length;
        const available = doctorsData.filter(d => d.is_available).length;
        const specializations = new Set(doctorsData.map(d => d.specialization)).size;
        return [
          { label: 'Total Doctors', value: total, icon: Stethoscope, color: 'text-primary-600', bgColor: 'bg-primary-50' },
          { label: 'Available', value: available, icon: UserCheck, color: 'text-secondary-600', bgColor: 'bg-secondary-50' },
          { label: 'Specializations', value: specializations, icon: ShieldCheck, color: 'text-warning-600', bgColor: 'bg-warning-50' },
        ];
      }
      case 'appointments': {
        const total = appointmentsData.length;
        const completed = appointmentsData.filter(a => a.status === 'completed').length;
        const cancelled = appointmentsData.filter(a => a.status === 'cancelled').length;
        const noShow = appointmentsData.filter(a => a.status === 'no_show').length;
        return [
          { label: 'Total Appointments', value: total, icon: CalendarDays, color: 'text-primary-600', bgColor: 'bg-primary-50' },
          { label: 'Completed', value: completed, icon: CheckCircle2, color: 'text-secondary-600', bgColor: 'bg-secondary-50' },
          { label: 'Cancelled', value: cancelled, icon: XCircle, color: 'text-danger-600', bgColor: 'bg-danger-50' },
          { label: 'No-show', value: noShow, icon: AlertCircle, color: 'text-slate-600', bgColor: 'bg-slate-100' },
        ];
      }
      case 'revenue': {
        const totalBilled = revenueData.reduce((sum, r) => sum + (Number(r.grand_total) || 0), 0);
        const totalCollected = revenueData.reduce((sum, r) => sum + (Number(r.paid_amount) || 0), 0);
        const outstanding = totalBilled - totalCollected;
        const pendingCount = revenueData.filter(r => r.payment_status === 'pending' || r.payment_status === 'partial').length;
        return [
          { label: 'Total Billed', value: formatCurrency(totalBilled), icon: Receipt, color: 'text-primary-600', bgColor: 'bg-primary-50' },
          { label: 'Total Collected', value: formatCurrency(totalCollected), icon: Wallet, color: 'text-secondary-600', bgColor: 'bg-secondary-50' },
          { label: 'Outstanding', value: formatCurrency(outstanding), icon: TrendingDown, color: 'text-danger-600', bgColor: 'bg-danger-50' },
          { label: 'Pending Invoices', value: pendingCount, icon: Clock, color: 'text-warning-600', bgColor: 'bg-warning-50' },
        ];
      }
      case 'inventory': {
        const total = inventoryData.length;
        const lowStock = inventoryData.filter(i => Number(i.quantity) > 0 && Number(i.quantity) <= Number(i.reorder_level)).length;
        const expiringSoon = inventoryData.filter(i => isExpiringSoon(i.expiry_date as string | null)).length;
        const outOfStock = inventoryData.filter(i => Number(i.quantity) <= 0).length;
        return [
          { label: 'Total Items', value: total, icon: Boxes, color: 'text-primary-600', bgColor: 'bg-primary-50' },
          { label: 'Low Stock', value: lowStock, icon: AlertTriangle, color: 'text-warning-600', bgColor: 'bg-warning-50' },
          { label: 'Expiring Soon', value: expiringSoon, icon: Clock, color: 'text-orange-600', bgColor: 'bg-orange-50' },
          { label: 'Out of Stock', value: outOfStock, icon: PackageX, color: 'text-danger-600', bgColor: 'bg-danger-50' },
        ];
      }
      case 'staff': {
        const total = staffData.length;
        const roleCounts: Record<string, number> = {};
        staffData.forEach(s => {
          const role = String(s.role ?? 'unknown');
          roleCounts[role] = (roleCounts[role] || 0) + 1;
        });
        const cards: SummaryCard[] = [
          { label: 'Total Staff', value: total, icon: UserCog, color: 'text-primary-600', bgColor: 'bg-primary-50' },
        ];
        Object.entries(roleCounts).forEach(([role, count]) => {
          cards.push({
            label: ROLE_LABELS[role] ?? role,
            value: count,
            icon: UserCheck,
            color: 'text-secondary-600',
            bgColor: 'bg-secondary-50',
          });
        });
        return cards;
      }
    }
  }, [activeReport, patientsData, doctorsData, appointmentsData, revenueData, inventoryData, staffData]);

  /** Simple CSS bar chart data derived from the current report. */
  const chartData = useMemo<{ label: string; value: number; color: string }[]>(() => {
    switch (activeReport) {
      case 'patients': {
        const counts: Record<string, number> = { male: 0, female: 0, other: 0 };
        patientsData.forEach(p => {
          const g = String(p.gender ?? 'other');
          counts[g] = (counts[g] || 0) + 1;
        });
        return [
          { label: 'Male', value: counts.male || 0, color: 'bg-primary-500' },
          { label: 'Female', value: counts.female || 0, color: 'bg-secondary-500' },
          { label: 'Other', value: counts.other || 0, color: 'bg-warning-500' },
        ];
      }
      case 'doctors': {
        const bySpec: Record<string, number> = {};
        doctorsData.forEach(d => {
          const s = String(d.specialization ?? 'Unknown');
          bySpec[s] = (bySpec[s] || 0) + 1;
        });
        const palette = ['bg-primary-500', 'bg-secondary-500', 'bg-warning-500', 'bg-danger-500', 'bg-orange-500', 'bg-teal-500', 'bg-purple-500'];
        return Object.entries(bySpec)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }));
      }
      case 'appointments': {
        const counts: Record<string, number> = {};
        appointmentsData.forEach(a => {
          const s = String(a.status ?? 'unknown');
          counts[s] = (counts[s] || 0) + 1;
        });
        const palette: Record<string, string> = {
          scheduled: 'bg-primary-500',
          confirmed: 'bg-secondary-500',
          in_progress: 'bg-warning-500',
          completed: 'bg-secondary-600',
          cancelled: 'bg-danger-500',
          no_show: 'bg-slate-500',
        };
        return Object.entries(counts).map(([label, value]) => ({
          label: label.replace(/_/g, ' '),
          value,
          color: palette[label] ?? 'bg-slate-400',
        }));
      }
      case 'revenue': {
        const byStatus: Record<string, number> = { paid: 0, partial: 0, pending: 0, refunded: 0 };
        revenueData.forEach(r => {
          const s = String(r.payment_status ?? 'pending');
          byStatus[s] = (byStatus[s] || 0) + (Number(r.grand_total) || 0);
        });
        const palette: Record<string, string> = {
          paid: 'bg-secondary-500',
          partial: 'bg-primary-500',
          pending: 'bg-warning-500',
          refunded: 'bg-slate-400',
        };
        return Object.entries(byStatus)
          .filter(([, v]) => v > 0)
          .map(([label, value]) => ({ label, value, color: palette[label] ?? 'bg-slate-400' }));
      }
      case 'inventory': {
        const counts: Record<string, number> = { medication: 0, supply: 0, equipment: 0 };
        inventoryData.forEach(i => {
          const t = String(i.type ?? 'supply');
          counts[t] = (counts[t] || 0) + 1;
        });
        return [
          { label: 'Medication', value: counts.medication || 0, color: 'bg-primary-500' },
          { label: 'Supply', value: counts.supply || 0, color: 'bg-secondary-500' },
          { label: 'Equipment', value: counts.equipment || 0, color: 'bg-warning-500' },
        ];
      }
      case 'staff': {
        const counts: Record<string, number> = {};
        staffData.forEach(s => {
          const r = String(s.role ?? 'unknown');
          counts[r] = (counts[r] || 0) + 1;
        });
        const palette: Record<string, string> = {
          admin: 'bg-purple-500',
          doctor: 'bg-primary-500',
          receptionist: 'bg-teal-500',
          pharmacist: 'bg-orange-500',
          billing_staff: 'bg-secondary-500',
        };
        return Object.entries(counts).map(([label, value]) => ({
          label: ROLE_LABELS[label] ?? label,
          value,
          color: palette[label] ?? 'bg-slate-400',
        }));
      }
    }
  }, [activeReport, patientsData, doctorsData, appointmentsData, revenueData, inventoryData, staffData]);

  const maxChartValue = Math.max(1, ...chartData.map(d => d.value));

  /* --------------------------- Actions --------------------------- */

  const handleRefresh = () => loadReport(activeReport);

  const handleExport = () => {
    if (currentRows.length === 0) {
      addToast('warning', 'No data available to export');
      return;
    }

    const stamp = new Date().toISOString().split('T')[0];

    switch (activeReport) {
      case 'patients': {
        exportToCsv(
          `patients-report-${stamp}`,
          ['MRN', 'Full Name', 'Gender', 'Phone', 'Status', 'Registered On'],
          currentRows.map(p => [
            p.mrn,
            p.full_name,
            p.gender ?? '',
            p.phone ?? '',
            p.is_active ? 'Active' : 'Inactive',
            p.created_at ? formatDate(p.created_at as string) : '',
          ]),
        );
        break;
      }
      case 'doctors': {
        exportToCsv(
          `doctors-report-${stamp}`,
          ['Full Name', 'Staff ID', 'Specialization', 'License No.', 'Consultation Fee', 'Available'],
          currentRows.map(d => {
            const profile = d.profile as Record<string, unknown> | null;
            return [
              profile?.full_name ?? '',
              profile?.staff_id ?? '',
              d.specialization,
              d.license_number,
              d.consultation_fee,
              d.is_available ? 'Yes' : 'No',
            ];
          }),
        );
        break;
      }
      case 'appointments': {
        exportToCsv(
          `appointments-report-${stamp}`,
          ['Appointment ID', 'Date', 'Start', 'End', 'Status', 'Type', 'Patient Name', 'MRN', 'Doctor', 'Specialization'],
          currentRows.map(a => {
            const patient = a.patient as Record<string, unknown> | null;
            const doctor = a.doctor as Record<string, unknown> | null;
            const docProfile = doctor?.profile as Record<string, unknown> | null;
            return [
              a.id,
              a.appointment_date,
              a.start_time,
              a.end_time,
              a.status,
              a.type,
              patient?.full_name ?? '',
              patient?.mrn ?? '',
              docProfile?.full_name ?? '',
              doctor?.specialization ?? '',
            ];
          }),
        );
        break;
      }
      case 'revenue': {
        exportToCsv(
          `revenue-report-${stamp}`,
          ['Invoice No.', 'Patient Name', 'MRN', 'Total Amount', 'Discount', 'Grand Total', 'Paid Amount', 'Payment Status', 'Created On'],
          currentRows.map(r => {
            const patient = r.patient as Record<string, unknown> | null;
            return [
              r.invoice_number,
              patient?.full_name ?? '',
              patient?.mrn ?? '',
              r.total_amount,
              r.discount,
              r.grand_total,
              r.paid_amount,
              r.payment_status,
              r.created_at ? formatDate(r.created_at as string) : '',
            ];
          }),
        );
        break;
      }
      case 'inventory': {
        exportToCsv(
          `inventory-report-${stamp}`,
          ['Name', 'Type', 'Category', 'SKU', 'Quantity', 'Unit', 'Reorder Level', 'Unit Price', 'Expiry Date', 'Manufacturer', 'Location', 'Active'],
          currentRows.map(i => [
            i.name,
            i.type,
            i.category ?? '',
            i.sku ?? '',
            i.quantity,
            i.unit,
            i.reorder_level,
            i.unit_price,
            i.expiry_date ? formatDate(i.expiry_date as string) : '',
            i.manufacturer ?? '',
            i.location ?? '',
            i.is_active ? 'Yes' : 'No',
          ]),
        );
        break;
      }
      case 'staff': {
        exportToCsv(
          `staff-report-${stamp}`,
          ['Full Name', 'Role', 'Staff ID', 'Email Verified', 'Created On'],
          currentRows.map(s => [
            s.full_name ?? '',
            ROLE_LABELS[String(s.role)] ?? s.role ?? '',
            s.staff_id ?? '',
            s.email_verified ? 'Yes' : 'No',
            s.created_at ? formatDate(s.created_at as string) : '',
          ]),
        );
        break;
      }
    }

    addToast('success', 'Report exported to CSV');
  };

  const handlePrint = () => {
    if (currentRows.length === 0) {
      addToast('warning', 'No data available to print');
      return;
    }
    window.print();
  };

  const showDateRange = activeReport === 'appointments' || activeReport === 'revenue';

  /* --------------------------- Render --------------------------- */

  return (
    <div className="space-y-6">
      {/* Print-only header (hidden on screen) */}
      <div className="print-only hidden">
        <h1 className="text-2xl font-bold">Hospital Management System — Reports</h1>
        <p className="text-sm text-slate-600">
          {REPORT_TABS.find(t => t.id === activeReport)?.label} Report — Generated on {formatDate(new Date().toISOString())}
        </p>
      </div>

      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
            <FileBarChart size={22} className="text-primary-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Reports & Analytics</h1>
            <p className="text-sm text-slate-500">Generate, export, and print hospital reports</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={16} className={loading ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Download size={16} />}
            onClick={handleExport}
            disabled={loading || currentRows.length === 0}
          >
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Printer size={16} />}
            onClick={handlePrint}
            disabled={loading || currentRows.length === 0}
          >
            Print
          </Button>
        </div>
      </div>

      {/* Report type tabs */}
      <Card padding="none" className="no-print">
        <div className="flex flex-wrap gap-1 p-2">
          {REPORT_TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeReport === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveReport(tab.id)}
                className={[
                  'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100',
                ].join(' ')}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Date range filter (appointments + revenue) */}
      {showDateRange && (
        <Card className="no-print">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                To Date
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshCw size={16} className={loading ? 'animate-spin' : ''} />}
              onClick={handleRefresh}
              loading={loading}
            >
              Apply
            </Button>
          </div>
        </Card>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Card key={`${card.label}-${idx}`} className="report-card">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.bgColor}`}>
                  <Icon size={20} className={card.color} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider truncate">
                    {card.label}
                  </p>
                  <p className="text-xl font-bold text-slate-800 mt-0.5 truncate">{card.value}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* CSS bar chart */}
        <Card className="xl:col-span-1 report-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">
              {REPORT_TABS.find(t => t.id === activeReport)?.label} Distribution
            </h3>
            <TrendingUp size={16} className="text-slate-400" />
          </div>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-sm text-slate-400">
              No chart data available
            </div>
          ) : (
            <div className="space-y-3">
              {chartData.map((bar, idx) => (
                <div key={`${bar.label}-${idx}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-600 capitalize truncate pr-2">
                      {bar.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {activeReport === 'revenue' ? formatCurrency(bar.value) : bar.value}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`${bar.color} h-2.5 rounded-full transition-all duration-500 ease-out`}
                      style={{ width: `${(bar.value / maxChartValue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Data table */}
        <Card padding="none" className="xl:col-span-2 report-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">
              {REPORT_TABS.find(t => t.id === activeReport)?.label} Details
            </h3>
            <span className="text-xs text-slate-500">
              {currentRows.length} {currentRows.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={28} className="animate-spin text-primary-500" />
            </div>
          ) : currentRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <FileBarChart size={40} className="mb-3" />
              <p className="text-sm font-medium">No data available</p>
              <p className="text-xs">Try adjusting filters or refreshing the report</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                {/* ---------------- Patients ---------------- */}
                {activeReport === 'patients' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['MRN', 'Full Name', 'Gender', 'Phone', 'Status', 'Registered'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {patientsData.map((p, idx) => (
                        <tr key={(p.mrn as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3 text-sm font-medium text-slate-700">{p.mrn as string}</td>
                          <td className="px-5 py-3 text-sm text-slate-700">{p.full_name as string}</td>
                          <td className="px-5 py-3 text-sm text-slate-600 capitalize">{(p.gender as string) ?? '-'}</td>
                          <td className="px-5 py-3 text-sm text-slate-600">{(p.phone as string) ?? '-'}</td>
                          <td className="px-5 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.is_active ? 'bg-secondary-100 text-secondary-700' : 'bg-slate-100 text-slate-600'}`}>
                              {p.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-sm text-slate-600">{p.created_at ? formatDate(p.created_at as string) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                )}

                {/* ---------------- Doctors ---------------- */}
                {activeReport === 'doctors' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['Name', 'Staff ID', 'Specialization', 'License', 'Fee', 'Available'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {doctorsData.map((d, idx) => {
                        const profile = d.profile as Record<string, unknown> | null;
                        return (
                          <tr key={(d.id as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{(profile?.full_name as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{(profile?.staff_id as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{d.specialization as string}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{d.license_number as string}</td>
                            <td className="px-5 py-3 text-sm text-slate-700 font-medium">{formatCurrency(Number(d.consultation_fee) || 0)}</td>
                            <td className="px-5 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${d.is_available ? 'bg-secondary-100 text-secondary-700' : 'bg-slate-100 text-slate-600'}`}>
                                {d.is_available ? 'Available' : 'Unavailable'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </>
                )}

                {/* ---------------- Appointments ---------------- */}
                {activeReport === 'appointments' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['Date', 'Time', 'Patient', 'Doctor', 'Specialization', 'Type', 'Status'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {appointmentsData.map((a, idx) => {
                        const patient = a.patient as Record<string, unknown> | null;
                        const doctor = a.doctor as Record<string, unknown> | null;
                        const docProfile = doctor?.profile as Record<string, unknown> | null;
                        const status = String(a.status ?? '');
                        return (
                          <tr key={(a.id as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm text-slate-700 whitespace-nowrap">{a.appointment_date as string}</td>
                            <td className="px-5 py-3 text-sm text-slate-600 whitespace-nowrap">{a.start_time as string} – {a.end_time as string}</td>
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{(patient?.full_name as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{(docProfile?.full_name as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{(doctor?.specialization as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm text-slate-600 capitalize">{(a.type as string)?.replace(/_/g, ' ') ?? '-'}</td>
                            <td className="px-5 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${APPOINTMENT_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600'}`}>
                                {status.replace(/_/g, ' ')}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </>
                )}

                {/* ---------------- Revenue ---------------- */}
                {activeReport === 'revenue' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['Invoice No.', 'Patient', 'Grand Total', 'Paid', 'Outstanding', 'Status', 'Date'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {revenueData.map((r, idx) => {
                        const patient = r.patient as Record<string, unknown> | null;
                        const grand = Number(r.grand_total) || 0;
                        const paid = Number(r.paid_amount) || 0;
                        const outstanding = grand - paid;
                        const status = String(r.payment_status ?? '');
                        return (
                          <tr key={(r.id as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{r.invoice_number as string}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{(patient?.full_name as string) ?? '-'}</td>
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{formatCurrency(grand)}</td>
                            <td className="px-5 py-3 text-sm text-secondary-600 font-medium">{formatCurrency(paid)}</td>
                            <td className="px-5 py-3 text-sm text-danger-600 font-medium">{formatCurrency(outstanding)}</td>
                            <td className="px-5 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${PAYMENT_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600'}`}>
                                {status}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-sm text-slate-600 whitespace-nowrap">{r.created_at ? formatDate(r.created_at as string) : '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </>
                )}

                {/* ---------------- Inventory ---------------- */}
                {activeReport === 'inventory' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['Name', 'Type', 'Qty', 'Unit', 'Reorder Lvl', 'Unit Price', 'Expiry', 'Status'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inventoryData.map((i, idx) => {
                        const qty = Number(i.quantity) || 0;
                        const reorder = Number(i.reorder_level) || 0;
                        const outOfStock = qty <= 0;
                        const lowStock = qty > 0 && qty <= reorder;
                        const expiring = isExpiringSoon(i.expiry_date as string | null);
                        const type = String(i.type ?? '');
                        return (
                          <tr key={(i.id as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{i.name as string}</td>
                            <td className="px-5 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${INVENTORY_TYPE_STYLES[type] ?? 'bg-slate-100 text-slate-600'}`}>
                                {type}
                              </span>
                            </td>
                            <td className={`px-5 py-3 text-sm font-medium ${outOfStock ? 'text-danger-600' : lowStock ? 'text-warning-600' : 'text-slate-700'}`}>
                              {qty}
                            </td>
                            <td className="px-5 py-3 text-sm text-slate-600">{i.unit as string}</td>
                            <td className="px-5 py-3 text-sm text-slate-600">{reorder}</td>
                            <td className="px-5 py-3 text-sm text-slate-700">{formatCurrency(Number(i.unit_price) || 0)}</td>
                            <td className="px-5 py-3 text-sm text-slate-600 whitespace-nowrap">
                              {i.expiry_date ? formatDate(i.expiry_date as string) : '-'}
                              {expiring && <span className="ml-1 text-warning-600">⚠</span>}
                            </td>
                            <td className="px-5 py-3">
                              {outOfStock ? (
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-danger-100 text-danger-700">Out of Stock</span>
                              ) : lowStock ? (
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-warning-100 text-warning-700">Low Stock</span>
                              ) : (
                                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-secondary-100 text-secondary-700">In Stock</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </>
                )}

                {/* ---------------- Staff ---------------- */}
                {activeReport === 'staff' && (
                  <>
                    <thead className="bg-slate-50">
                      <tr>
                        {['Full Name', 'Role', 'Staff ID', 'Email Verified', 'Created On'].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffData.map((s, idx) => {
                        const role = String(s.role ?? '');
                        return (
                          <tr key={(s.id as string) ?? idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm font-medium text-slate-700">{(s.full_name as string) ?? '-'}</td>
                            <td className="px-5 py-3">
                              <span className="px-2 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-700">
                                {ROLE_LABELS[role] ?? role}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-sm text-slate-600">{(s.staff_id as string) ?? '-'}</td>
                            <td className="px-5 py-3">
                              {s.email_verified ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary-600">
                                  <CheckCircle2 size={14} /> Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning-600">
                                  <AlertCircle size={14} /> Unverified
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-sm text-slate-600">{s.created_at ? formatDate(s.created_at as string) : '-'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Print-specific CSS */}
      <style>{`
        @media print {
          /* Hide everything by default */
          body * {
            visibility: hidden;
          }
          /* Show the report area and its descendants */
          .print-only,
          .print-only *,
          .report-card,
          .report-card * {
            visibility: visible;
          }
          /* Show print-only header */
          .print-only {
            display: block !important;
            margin-bottom: 16px;
          }
          /* Reset layout for print */
          .report-card {
            box-shadow: none !important;
            border: 1px solid #e2e8f0 !important;
            page-break-inside: avoid;
          }
          /* Stack chart + table full width */
          .report-card {
            width: 100% !important;
          }
          /* Ensure tables don't overflow */
          table {
            width: 100% !important;
            font-size: 11px !important;
          }
          th, td {
            padding: 6px 8px !important;
          }
          /* Remove hover backgrounds */
          tr:hover {
            background: transparent !important;
          }
          /* Page setup */
          @page {
            margin: 1.5cm;
          }
        }
      `}</style>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
