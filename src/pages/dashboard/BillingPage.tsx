// src/pages/dashboard/BillingPage.tsx

import { useState, useEffect, useRef } from 'react';
import {
  Receipt,
  Search,
  Plus,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  DollarSign,
  FileText,
  Loader2,
  Filter,
  RefreshCw,
  CreditCard,
  Banknote,
  AlertCircle,
  Clock,
  Printer,
  Download,
  Trash2,
  Edit2,
  CheckCircle,
  Calendar,
  Building2,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getInvoices,
  createInvoice,
  updateInvoicePayment,
  getPatients,
  getInvoice,
} from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import { supabase } from '../../services/supabase';
import type { Invoice, Patient, PaymentMethod, PaymentStatus, InvoiceFormData } from '../../types';

const STATUS_COLORS: Record<PaymentStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  partial: 'bg-blue-100 text-blue-700 border-blue-200',
  paid: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  refunded: 'bg-red-100 text-red-700 border-red-200',
};

const STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  partial: 'Partially Paid',
  paid: 'Paid',
  refunded: 'Refunded',
};

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'insurance', 'bank_transfer'];
const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  insurance: 'Insurance',
  bank_transfer: 'Bank Transfer',
};

const ITEMS_PER_PAGE = 10;

// Local form data interface
interface LocalFormData {
  patient_id: string;
  consultation_fee: string;
  medication_charges: string;
  other_charges: string;
  discount: string;
  payment_method: PaymentMethod;
  notes: string;
}

interface ReceiptData {
  invoice: Invoice;
  paymentAmount: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  transactionId: string;
  date: string;
  isFullPayment: boolean;
}

export default function BillingPage() {
  const { toasts, addToast, removeToast } = useToast();
  const receiptRef = useRef<HTMLDivElement>(null);

  // State
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'view' | 'payment' | 'edit' | 'receipt'>('create');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState<LocalFormData>({
    patient_id: '',
    consultation_fee: '',
    medication_charges: '',
    other_charges: '',
    discount: '',
    payment_method: 'cash',
    notes: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Payment form state
  const [paymentForm, setPaymentForm] = useState({
    paid_amount: '',
    payment_method: 'cash' as PaymentMethod,
    payment_reference: '',
  });
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});

  // Receipt state
  const [receiptData, setReceiptData] = useState<ReceiptData>({
    invoice: null as any,
    paymentAmount: 0,
    paymentMethod: 'cash',
    paymentReference: '',
    transactionId: '',
    date: '',
    isFullPayment: false,
  });

  // Fetch invoices with error handling
  const fetchInvoices = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const data = await getInvoices({
        status: statusFilter === 'all' ? undefined : statusFilter,
      });

      let filtered = data || [];
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = data.filter(inv =>
          inv.invoice_number?.toLowerCase().includes(query) ||
          inv.patient?.full_name?.toLowerCase().includes(query) ||
          inv.patient?.mrn?.toLowerCase().includes(query)
        );
      }

      setInvoices(filtered);
      setTotalCount(filtered.length);
    } catch (err: any) {
      const handled = handleApiError(err, 'BillingPage');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load invoices');
        addToast('error', 'Failed to load invoices');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch patients with error handling
  const fetchPatients = async () => {
    try {
      const { data } = await getPatients({ isActive: true });
      setPatients(data || []);
    } catch (err: any) {
      const handled = handleApiError(err, 'fetchPatients');
      if (!handled) {
        console.error('Failed to load patients:', err);
      }
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchPatients();
  }, [statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Form handlers
  const resetForm = () => {
    setFormData({
      patient_id: '',
      consultation_fee: '',
      medication_charges: '',
      other_charges: '',
      discount: '',
      payment_method: 'cash',
      notes: '',
    });
    setFormErrors({});
  };

  const handleOpenCreate = () => {
    resetForm();
    setModalMode('create');
    setSelectedInvoice(null);
    setShowModal(true);
  };

  const handleOpenView = async (invoice: Invoice) => {
    try {
      const fullInvoice = await getInvoice(invoice.id);
      if (fullInvoice) {
        setSelectedInvoice(fullInvoice);
      } else {
        setSelectedInvoice(invoice);
      }
    } catch (err: any) {
      const handled = handleApiError(err, 'handleOpenView');
      if (!handled) {
        setSelectedInvoice(invoice);
      }
    }
    setModalMode('view');
    setShowModal(true);
  };

  const handleOpenEdit = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setFormData({
      patient_id: invoice.patient_id,
      consultation_fee: String(invoice.consultation_fee || 0),
      medication_charges: String(invoice.medication_charges || 0),
      other_charges: String(invoice.other_charges || 0),
      discount: String(invoice.discount || 0),
      payment_method: invoice.payment_method || 'cash',
      notes: invoice.notes || '',
    });
    setFormErrors({});
    setModalMode('edit');
    setShowModal(true);
  };

  const handleOpenPayment = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentForm({
      paid_amount: '',
      payment_method: 'cash',
      payment_reference: '',
    });
    setPaymentErrors({});
    setModalMode('payment');
    setShowModal(true);
  };

  const handleOpenReceipt = (invoice: Invoice, paymentAmount: number, paymentMethod: PaymentMethod, paymentReference: string) => {
    const isFullPayment = invoice.payment_status === 'paid' || invoice.grand_total - invoice.paid_amount <= 0;

    const amountToShow = isFullPayment ? invoice.paid_amount : paymentAmount;

    setReceiptData({
      invoice,
      paymentAmount: amountToShow,
      paymentMethod,
      paymentReference,
      transactionId: `TXN-${Date.now().toString().slice(-8)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      date: new Date().toISOString(),
      isFullPayment,
    });
    setModalMode('receipt');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedInvoice(null);
    resetForm();
    setPaymentErrors({});
    setDeleteConfirm(null);
    // Reset receipt data when closing
    setReceiptData({
      invoice: null as any,
      paymentAmount: 0,
      paymentMethod: 'cash',
      paymentReference: '',
      transactionId: '',
      date: '',
      isFullPayment: false,
    });
  };

  // Calculate totals
  const calculateTotals = () => {
    const consultation = parseFloat(formData.consultation_fee) || 0;
    const medication = parseFloat(formData.medication_charges) || 0;
    const other = parseFloat(formData.other_charges) || 0;
    const discount = parseFloat(formData.discount) || 0;
    const subtotal = consultation + medication + other;
    const grandTotal = Math.max(0, subtotal - discount);
    return { subtotal, discount, grandTotal };
  };

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.patient_id) {
      errors.patient_id = 'Please select a patient';
    }

    if (formData.consultation_fee && parseFloat(formData.consultation_fee) < 0) {
      errors.consultation_fee = 'Invalid amount';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Form submit with error handling
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setFormLoading(true);

      const invoiceData: InvoiceFormData = {
        patient_id: formData.patient_id,
        appointment_id: null,
        consultation_fee: parseFloat(formData.consultation_fee) || 0,
        medication_charges: parseFloat(formData.medication_charges) || 0,
        other_charges: parseFloat(formData.other_charges) || 0,
        discount: parseFloat(formData.discount) || 0,
        payment_method: formData.payment_method,
        notes: formData.notes || '',
      };

      const newInvoice = await createInvoice(invoiceData);
      addToast('success', 'Invoice created successfully');

      const totalAmount = parseFloat(formData.consultation_fee) || 0;
      if (totalAmount > 0) {
        handleOpenReceipt(newInvoice, totalAmount, formData.payment_method, '');
      }

      fetchInvoices(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSubmit');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to create invoice');
      }
    } finally {
      setFormLoading(false);
      // Don't close modal immediately, let receipt open
      if (parseFloat(formData.consultation_fee) <= 0) {
        handleCloseModal();
      }
    }
  };

  // Edit submit with error handling
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedInvoice) return;

    try {
      setFormLoading(true);

      const updateData = {
        patient_id: formData.patient_id,
        consultation_fee: parseFloat(formData.consultation_fee) || 0,
        medication_charges: parseFloat(formData.medication_charges) || 0,
        other_charges: parseFloat(formData.other_charges) || 0,
        discount: parseFloat(formData.discount) || 0,
        payment_method: formData.payment_method,
        notes: formData.notes || '',
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('invoices')
        .update(updateData)
        .eq('id', selectedInvoice.id);

      if (updateError) {
        const handled = handleApiError(updateError, 'handleEditSubmit');
        if (!handled) throw updateError;
      }

      addToast('success', 'Invoice updated successfully');
      handleCloseModal();
      fetchInvoices(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleEditSubmit');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update invoice');
      }
    } finally {
      setFormLoading(false);
    }
  };

  // Payment submit with error handling
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedInvoice) return;

    const errors: Record<string, string> = {};
    if (!paymentForm.paid_amount || parseFloat(paymentForm.paid_amount) <= 0) {
      errors.paid_amount = 'Enter a valid amount';
    }
    setPaymentErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      setFormLoading(true);

      const paidAmount = parseFloat(paymentForm.paid_amount);

      await updateInvoicePayment(selectedInvoice.id, {
        paid_amount: paidAmount,
        payment_method: paymentForm.payment_method,
        payment_reference: paymentForm.payment_reference || undefined,
      });

      addToast('success', 'Payment recorded successfully');

      const updatedInvoice = await getInvoice(selectedInvoice.id);
      const invoiceToUse = updatedInvoice || selectedInvoice;

      // Open receipt with the payment details
      handleOpenReceipt(
        invoiceToUse,
        paidAmount,
        paymentForm.payment_method,
        paymentForm.payment_reference || ''
      );

      fetchInvoices(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handlePaymentSubmit');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to record payment');
      }
    } finally {
      setFormLoading(false);
      // Don't close modal, receipt will open
    }
  };

  // Delete handler with error handling
  const handleDelete = async (invoiceId: string) => {
    try {
      setFormLoading(true);
      const { error: deleteError } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId);

      if (deleteError) {
        const handled = handleApiError(deleteError, 'handleDelete');
        if (!handled) throw deleteError;
      }

      addToast('success', 'Invoice deleted successfully');
      setDeleteConfirm(null);
      fetchInvoices(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleDelete');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to delete invoice');
      }
    } finally {
      setFormLoading(false);
    }
  };

  // Refresh handler
  const handleRefresh = () => {
    fetchInvoices(false);
  };

  // Print receipt
  const handlePrintReceipt = () => {
    const printContent = document.getElementById('receipt-print-area');
    if (printContent) {
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContent.innerHTML;
      window.print();
      document.body.innerHTML = originalContents;
      window.location.reload();
    }
  };

  // Download PDF receipt
  const handleDownloadPDF = () => {
    const printContent = document.getElementById('receipt-print-area');
    if (printContent) {
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContent.innerHTML;
      window.print();
      document.body.innerHTML = originalContents;
      window.location.reload();
    }
  };

  // Format currency
  const formatCurrency = (amount: number): string => {
    return `PKR ${amount.toLocaleString()}`;
  };

  // Format date
  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateStr: string): string => {
    return new Date(dateStr).toLocaleString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get outstanding payments
  const outstandingInvoices = invoices.filter(
    inv => inv.payment_status === 'pending' || inv.payment_status === 'partial'
  );

  // Pagination
  const paginatedInvoices = invoices.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const totals = calculateTotals();

  // Generate invoice number for display
  const getInvoiceNumber = (invoice: Invoice) => {
    return invoice.invoice_number || `INV-${String(invoice.id).slice(0, 8).toUpperCase()}`;
  };

  // Receipt component
  const ReceiptContent = ({ data }: { data: ReceiptData }) => {
    const inv = data.invoice;
    const remainingBalance = inv.grand_total - inv.paid_amount;

    if (!inv) return null;

    return (
      <div id="receipt-print-area" className="p-8 bg-white max-w-2xl mx-auto" ref={receiptRef}>
        <div className="text-center border-b-2 border-slate-200 pb-4 mb-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Building2 size={32} className="text-primary-600" />
            <h1 className="text-2xl font-bold text-slate-800">Subhan Care Hospital</h1>
          </div>
          <p className="text-sm text-slate-500">123 Healthcare Boulevard, Medical City</p>
          <p className="text-sm text-slate-500">Phone: +92-123-4567890 | Email: info@subhancare.com</p>
        </div>

        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800">PAYMENT RECEIPT</h2>
            <p className="text-sm text-slate-500">Receipt #: {data.transactionId}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-600">Date: {formatDateTime(data.date)}</p>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${STATUS_COLORS[inv.payment_status]}`}>
              {data.isFullPayment ? 'FULLY PAID' : STATUS_LABELS[inv.payment_status]}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-slate-50 rounded-lg">
          <div>
            <p className="text-xs text-slate-500 uppercase">Invoice #</p>
            <p className="font-semibold text-slate-800">{getInvoiceNumber(inv)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Payment Method</p>
            <p className="font-semibold text-slate-800 capitalize">{PAYMENT_METHOD_LABELS[data.paymentMethod]}</p>
          </div>
          {data.paymentReference && (
            <div className="col-span-2">
              <p className="text-xs text-slate-500 uppercase">Reference</p>
              <p className="font-semibold text-slate-800">{data.paymentReference}</p>
            </div>
          )}
        </div>

        <div className="p-4 bg-primary-50 rounded-lg border border-primary-200 mb-4">
          <p className="text-xs text-primary-600 uppercase mb-1">Patient Information</p>
          <p className="font-semibold text-slate-800">{inv.patient?.full_name}</p>
          <p className="text-sm text-slate-500">MRN: {inv.patient?.mrn}</p>
        </div>

        <table className="w-full border-collapse mb-4">
          <thead>
            <tr className="bg-slate-100">
              <th className="text-left text-xs font-semibold text-slate-600 uppercase px-4 py-2">Description</th>
              <th className="text-right text-xs font-semibold text-slate-600 uppercase px-4 py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.consultation_fee > 0 && (
              <tr className="border-b border-slate-100">
                <td className="px-4 py-2 text-sm text-slate-700">Consultation Fee</td>
                <td className="px-4 py-2 text-sm text-slate-800 text-right">{formatCurrency(inv.consultation_fee)}</td>
              </tr>
            )}
            {inv.medication_charges > 0 && (
              <tr className="border-b border-slate-100">
                <td className="px-4 py-2 text-sm text-slate-700">Medication Charges</td>
                <td className="px-4 py-2 text-sm text-slate-800 text-right">{formatCurrency(inv.medication_charges)}</td>
              </tr>
            )}
            {inv.other_charges > 0 && (
              <tr className="border-b border-slate-100">
                <td className="px-4 py-2 text-sm text-slate-700">Other Charges</td>
                <td className="px-4 py-2 text-sm text-slate-800 text-right">{formatCurrency(inv.other_charges)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200">
              <td className="px-4 py-2 text-sm font-medium text-slate-700">Subtotal</td>
              <td className="px-4 py-2 text-sm text-slate-800 text-right">{formatCurrency(inv.total_amount)}</td>
            </tr>
            {inv.discount > 0 && (
              <tr>
                <td className="px-4 py-2 text-sm font-medium text-red-600">Discount</td>
                <td className="px-4 py-2 text-sm text-red-600 text-right">-{formatCurrency(inv.discount)}</td>
              </tr>
            )}
            <tr className="border-t-2 border-slate-300">
              <td className="px-4 py-2 text-lg font-bold text-slate-800">Grand Total</td>
              <td className="px-4 py-2 text-lg font-bold text-slate-800 text-right">{formatCurrency(inv.grand_total)}</td>
            </tr>
            <tr className="bg-emerald-50">
              <td className="px-4 py-2 text-base font-bold text-emerald-700">Amount Paid</td>
              <td className="px-4 py-2 text-base font-bold text-emerald-700 text-right">{formatCurrency(data.paymentAmount)}</td>
            </tr>
            {remainingBalance > 0 && (
              <tr>
                <td className="px-4 py-2 text-sm font-medium text-amber-700">Remaining Balance</td>
                <td className="px-4 py-2 text-sm font-bold text-amber-700 text-right">{formatCurrency(remainingBalance)}</td>
              </tr>
            )}
            {data.isFullPayment && (
              <tr>
                <td className="px-4 py-2 text-base font-bold text-green-700 text-center" colSpan={2}>
                  ✓ FULLY PAID
                </td>
              </tr>
            )}
          </tfoot>
        </table>

        {inv.notes && (
          <div className="p-4 bg-slate-50 rounded-lg mb-4">
            <p className="text-xs text-slate-500 uppercase mb-1">Notes</p>
            <p className="text-sm text-slate-700">{inv.notes}</p>
          </div>
        )}

        <div className="text-center text-xs text-slate-400 mt-8 pt-4 border-t border-slate-200">
          <p>Thank you for choosing Subhan Care Hospital</p>
          <p className="mt-1">This is a system generated receipt. No signature required.</p>
        </div>
      </div>
    );
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading invoices...</p>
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

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Receipt size={28} className="text-primary-600" />
            Billing & Invoices
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Generate and manage patient invoices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
            Generate Invoice
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
              <FileText size={24} className="text-indigo-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{invoices.length}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total Invoices</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Clock size={24} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">
                {invoices.filter(i => i.payment_status === 'pending').length}
              </p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Pending</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <AlertCircle size={24} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">
                {invoices.filter(i => i.payment_status === 'partial').length}
              </p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Partially Paid</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-rose-50 to-rose-100 border-rose-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center">
              <DollarSign size={24} className="text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">
                {formatCurrency(
                  outstandingInvoices.reduce((sum, inv) => sum + (inv.grand_total - inv.paid_amount), 0)
                )}
              </p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Outstanding</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice number, patient or MRN..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </Card>

      {/* Invoices Table */}
      <Card padding="none">
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Receipt size={48} className="text-slate-300 mb-4" />
            <p className="text-slate-600 font-medium mb-1">No invoices found</p>
            <p className="text-slate-500 text-sm mb-4">
              {searchQuery ? 'Try adjusting your search' : 'Generate an invoice to get started'}
            </p>
            <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
              Generate Invoice
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-50 to-slate-100 border-b-2 border-slate-200">
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Invoice #</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Patient</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Date</th>
                    <th className="text-right text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Total</th>
                    <th className="text-right text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Paid</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Status</th>
                    <th className="text-center text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedInvoices.map((invoice, index) => (
                    <tr key={invoice.id} className={`hover:bg-slate-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                      <td className="px-5 py-3">
                        <span className="text-sm font-mono font-medium text-slate-800">{getInvoiceNumber(invoice)}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 text-xs font-bold">
                              {(invoice.patient?.full_name || 'U')[0]}
                            </span>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-slate-800">{invoice.patient?.full_name || 'Unknown'}</span>
                            {invoice.patient?.mrn && (
                              <p className="text-xs text-slate-400">MRN: {invoice.patient.mrn}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">{formatDate(invoice.created_at)}</td>
                      <td className="px-5 py-3 text-sm font-medium text-slate-800 text-right">
                        {formatCurrency(invoice.grand_total)}
                      </td>
                      <td className="px-5 py-3 text-sm text-emerald-600 text-right">
                        {formatCurrency(invoice.paid_amount)}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[invoice.payment_status]}`}>
                          {STATUS_LABELS[invoice.payment_status]}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenView(invoice)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(invoice)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={15} />
                          </button>
                          {invoice.payment_status !== 'paid' && invoice.payment_status !== 'refunded' && (
                            <button
                              onClick={() => handleOpenPayment(invoice)}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Record Payment"
                            >
                              <DollarSign size={15} />
                            </button>
                          )}
                          {(invoice.payment_status === 'paid' || invoice.payment_status === 'partial') && invoice.paid_amount > 0 && (
                            <button
                              onClick={() => {
                                handleOpenReceipt(
                                  invoice,
                                  invoice.paid_amount,
                                  invoice.payment_method || 'cash',
                                  invoice.payment_reference || ''
                                );
                              }}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="View Receipt"
                            >
                              <Receipt size={15} />
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteConfirm(invoice.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let page = i + 1;
                    if (totalPages > 5 && currentPage > 3) {
                      page = currentPage - 2 + i;
                      if (page > totalPages) page = totalPages - 4 + i;
                    }
                    return page;
                  }).filter(p => p > 0 && p <= totalPages).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 text-sm rounded-lg transition-colors ${currentPage === page
                        ? 'bg-primary-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Delete Invoice</h3>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete this invoice? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="w-full" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                className="w-full"
                loading={formLoading}
                onClick={() => handleDelete(deleteConfirm)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {modalMode === 'receipt' && receiptData.invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Receipt size={20} className="text-emerald-600" />
                Payment Receipt
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <ReceiptContent data={receiptData} />

              <div className="flex gap-3 pt-4 border-t border-slate-100 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  icon={<Printer size={16} />}
                  onClick={handlePrintReceipt}
                >
                  Print
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  icon={<Download size={16} />}
                  onClick={handleDownloadPDF}
                >
                  Download PDF
                </Button>
                <Button
                  type="button"
                  className="flex-1"
                  icon={<CheckCircle size={16} />}
                  onClick={handleCloseModal}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Modal */}
      {showModal && modalMode !== 'receipt' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                {modalMode === 'create' && <><Plus size={20} className="text-primary-600" /> Generate Invoice</>}
                {modalMode === 'edit' && <><Edit2 size={20} className="text-primary-600" /> Edit Invoice</>}
                {modalMode === 'view' && <><Eye size={20} className="text-primary-600" /> Invoice Details</>}
                {modalMode === 'payment' && <><DollarSign size={20} className="text-emerald-600" /> Record Payment</>}
              </h2>
              <button onClick={handleCloseModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {modalMode === 'view' && selectedInvoice ? (
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-slate-800">{getInvoiceNumber(selectedInvoice)}</p>
                      <p className="text-sm text-slate-500">Created {formatDateTime(selectedInvoice.created_at)}</p>
                    </div>
                    <span className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${STATUS_COLORS[selectedInvoice.payment_status]}`}>
                      {STATUS_LABELS[selectedInvoice.payment_status]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gradient-to-br from-primary-50 to-primary-100/50 rounded-lg border border-primary-200/50">
                      <p className="text-xs text-primary-600 uppercase mb-1 flex items-center gap-1"><User size={12} /> Patient</p>
                      <p className="font-semibold text-slate-800">{selectedInvoice.patient?.full_name || 'N/A'}</p>
                      <p className="text-sm text-slate-500">MRN: {selectedInvoice.patient?.mrn || 'N/A'}</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase mb-1 flex items-center gap-1"><Calendar size={12} /> Date</p>
                      <p className="font-semibold text-slate-800">{formatDate(selectedInvoice.created_at)}</p>
                      <p className="text-sm text-slate-500">Status: {STATUS_LABELS[selectedInvoice.payment_status]}</p>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Description</th>
                          <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedInvoice.consultation_fee > 0 && (
                          <tr>
                            <td className="px-4 py-3 text-sm text-slate-700">Consultation Fee</td>
                            <td className="px-4 py-3 text-sm text-slate-800 text-right">{formatCurrency(selectedInvoice.consultation_fee)}</td>
                          </tr>
                        )}
                        {selectedInvoice.medication_charges > 0 && (
                          <tr>
                            <td className="px-4 py-3 text-sm text-slate-700">Medication Charges</td>
                            <td className="px-4 py-3 text-sm text-slate-800 text-right">{formatCurrency(selectedInvoice.medication_charges)}</td>
                          </tr>
                        )}
                        {selectedInvoice.other_charges > 0 && (
                          <tr>
                            <td className="px-4 py-3 text-sm text-slate-700">Other Charges</td>
                            <td className="px-4 py-3 text-sm text-slate-800 text-right">{formatCurrency(selectedInvoice.other_charges)}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="text-slate-800">{formatCurrency(selectedInvoice.total_amount)}</span>
                    </div>
                    {selectedInvoice.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Discount</span>
                        <span className="text-red-600">-{formatCurrency(selectedInvoice.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                      <span className="text-slate-800">Grand Total</span>
                      <span className="text-slate-800">{formatCurrency(selectedInvoice.grand_total)}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-2">
                      <span className="text-emerald-600">Amount Paid</span>
                      <span className="text-emerald-600 font-medium">{formatCurrency(selectedInvoice.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-slate-700">Balance Due</span>
                      <span className="text-slate-800 font-bold">{formatCurrency(selectedInvoice.grand_total - selectedInvoice.paid_amount)}</span>
                    </div>
                  </div>

                  {selectedInvoice.notes && (
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-xs text-slate-500 uppercase mb-1">Notes</p>
                      <p className="text-sm text-slate-700">{selectedInvoice.notes}</p>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal}>
                      Close
                    </Button>
                    {(selectedInvoice.payment_status === 'paid' || selectedInvoice.payment_status === 'partial') && selectedInvoice.paid_amount > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        icon={<Receipt size={16} />}
                        onClick={() => {
                          handleOpenReceipt(
                            selectedInvoice,
                            selectedInvoice.paid_amount,
                            selectedInvoice.payment_method || 'cash',
                            selectedInvoice.payment_reference || ''
                          );
                        }}
                      >
                        View Receipt
                      </Button>
                    )}
                    {selectedInvoice.payment_status !== 'paid' && selectedInvoice.payment_status !== 'refunded' && (
                      <Button
                        type="button"
                        className="flex-1"
                        icon={<DollarSign size={16} />}
                        onClick={() => {
                          const inv = selectedInvoice;
                          setModalMode('payment');
                          handleOpenPayment(inv);
                        }}
                      >
                        Record Payment
                      </Button>
                    )}
                  </div>
                </div>
              ) : modalMode === 'payment' && selectedInvoice ? (
                <form onSubmit={handlePaymentSubmit} className="flex flex-col gap-5">
                  <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200">
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-slate-600">Invoice Total</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(selectedInvoice.grand_total)}</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-slate-600">Already Paid</span>
                      <span className="text-emerald-600">{formatCurrency(selectedInvoice.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                      <span className="text-slate-800">Remaining Balance</span>
                      <span className="text-primary-600">{formatCurrency(selectedInvoice.grand_total - selectedInvoice.paid_amount)}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Payment Amount <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={paymentForm.paid_amount}
                      onChange={e => setPaymentForm(prev => ({ ...prev, paid_amount: e.target.value }))}
                      min="0"
                      max={selectedInvoice.grand_total - selectedInvoice.paid_amount}
                      step="100"
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${paymentErrors.paid_amount ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                      placeholder="Enter amount"
                    />
                    {paymentErrors.paid_amount && (
                      <p className="text-xs text-red-500 mt-1">{paymentErrors.paid_amount}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment Method</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PAYMENT_METHODS.map(method => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentForm(prev => ({ ...prev, payment_method: method }))}
                          className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-colors ${paymentForm.payment_method === method
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                          {method === 'cash' && <Banknote size={20} />}
                          {method === 'card' && <CreditCard size={20} />}
                          {method === 'insurance' && <FileText size={20} />}
                          {method === 'bank_transfer' && <Banknote size={20} />}
                          <span className="text-xs font-medium capitalize">{method.replace('_', ' ')}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Reference (Optional)</label>
                    <input
                      type="text"
                      value={paymentForm.payment_reference}
                      onChange={e => setPaymentForm(prev => ({ ...prev, payment_reference: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                      placeholder="Transaction ID, receipt number, etc."
                    />
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button type="submit" fullWidth loading={formLoading} className="bg-gradient-to-r from-emerald-600 to-emerald-700">
                      Record Payment
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={modalMode === 'edit' ? handleEditSubmit : handleSubmit} className="flex flex-col gap-5">
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                    <div className="p-2 bg-primary-100 rounded-lg">
                      <Receipt size={20} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">
                        {modalMode === 'edit' ? 'Edit Invoice' : 'Generate New Invoice'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {modalMode === 'edit' ? 'Update invoice details below' : 'Fill in the details to generate a new invoice'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Patient <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.patient_id}
                      onChange={e => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.patient_id ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                    >
                      <option value="">Select patient...</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.full_name} ({p.mrn})</option>
                      ))}
                    </select>
                    {formErrors.patient_id && <p className="text-xs text-red-500 mt-1">{formErrors.patient_id}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Consultation Fee</label>
                      <input
                        type="number"
                        value={formData.consultation_fee}
                        onChange={e => setFormData(prev => ({ ...prev, consultation_fee: e.target.value }))}
                        min="0"
                        step="100"
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.consultation_fee ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                          }`}
                        placeholder="1500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Medication</label>
                      <input
                        type="number"
                        value={formData.medication_charges}
                        onChange={e => setFormData(prev => ({ ...prev, medication_charges: e.target.value }))}
                        min="0"
                        step="100"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Other</label>
                      <input
                        type="number"
                        value={formData.other_charges}
                        onChange={e => setFormData(prev => ({ ...prev, other_charges: e.target.value }))}
                        min="0"
                        step="100"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Discount (if any)</label>
                    <input
                      type="number"
                      value={formData.discount}
                      onChange={e => setFormData(prev => ({ ...prev, discount: e.target.value }))}
                      min="0"
                      step="100"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment Method</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PAYMENT_METHODS.map(method => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, payment_method: method }))}
                          className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-colors ${formData.payment_method === method
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                          {method === 'cash' && <Banknote size={20} />}
                          {method === 'card' && <CreditCard size={20} />}
                          {method === 'insurance' && <FileText size={20} />}
                          {method === 'bank_transfer' && <Banknote size={20} />}
                          <span className="text-xs font-medium capitalize">{method.replace('_', ' ')}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-500 uppercase mb-2">Invoice Summary</p>
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Subtotal</span>
                        <span className="text-slate-800">{formatCurrency(totals.subtotal)}</span>
                      </div>
                      {totals.discount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Discount</span>
                          <span className="text-red-600">-{formatCurrency(totals.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                        <span className="text-slate-800">Grand Total</span>
                        <span className="text-primary-600">{formatCurrency(totals.grandTotal)}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (Optional)</label>
                    <textarea
                      value={formData.notes}
                      onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none transition-all"
                      placeholder="Additional notes, invoice details..."
                    />
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button type="submit" fullWidth loading={formLoading} className="bg-gradient-to-r from-primary-600 to-primary-700">
                      {modalMode === 'edit' ? 'Update Invoice' : 'Generate Invoice'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}