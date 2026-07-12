import { useState, useEffect } from 'react';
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
  Download,
  Printer,
  CreditCard,
  Banknote,
  CheckCircle,
  AlertCircle,
  Clock,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getInvoices,
  getInvoice,
  createInvoice,
  updateInvoicePayment,
  getPatients,
  getDoctors,
  getAppointments,
} from '../../services/hospitalService';
import type { Invoice, Patient, Doctor, PaymentMethod, PaymentStatus } from '../../types';

const STATUS_COLORS: Record<PaymentStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  partial: 'bg-blue-100 text-blue-700',
  paid: 'bg-secondary-100 text-secondary-700',
  refunded: 'bg-danger-100 text-danger-700',
};

const STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  partial: 'Partially Paid',
  paid: 'Paid',
  refunded: 'Refunded',
};

const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'insurance', 'bank_transfer'];

const ITEMS_PER_PAGE = 10;

export default function BillingPage() {
  const { toasts, addToast, removeToast } = useToast();

  // State
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'view' | 'payment'>('create');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    consultation_fee: '',
    medication_charges: '',
    other_charges: '',
    discount: '',
    payment_method: 'cash' as PaymentMethod,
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

  // Fetch invoices
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const data = await getInvoices({
        status: statusFilter === 'all' ? undefined : statusFilter,
      });

      // Filter by search
      let filtered = data;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = data.filter(inv =>
          inv.invoice_number.toLowerCase().includes(query) ||
          inv.patient?.full_name?.toLowerCase().includes(query)
        );
      }

      setInvoices(filtered);
      setTotalCount(filtered.length);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  // Fetch patients
  const fetchPatients = async () => {
    try {
      const { data } = await getPatients({ isActive: true });
      setPatients(data);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  // Fetch doctors
  const fetchDoctors = async () => {
    try {
      const data = await getDoctors({ isAvailable: true });
      setDoctors(data);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchPatients();
    fetchDoctors();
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
    setSelectedInvoice(invoice);
    setModalMode('view');
    setShowModal(true);
  };

  const handleOpenPayment = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentForm({
      paid_amount: '',
      payment_method: 'cash',
      payment_reference: '',
    });
    setModalMode('payment');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedInvoice(null);
    resetForm();
    setPaymentErrors({});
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

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setFormLoading(true);

      await createInvoice({
        patient_id: formData.patient_id,
        appointment_id: null,
        consultation_fee: parseFloat(formData.consultation_fee) || 0,
        medication_charges: parseFloat(formData.medication_charges) || 0,
        other_charges: parseFloat(formData.other_charges) || 0,
        discount: parseFloat(formData.discount) || 0,
        payment_method: formData.payment_method,
        notes: formData.notes || null,
      });

      addToast('success', 'Invoice created successfully');
      handleCloseModal();
      fetchInvoices();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create invoice');
    } finally {
      setFormLoading(false);
    }
  };

  // Payment submit
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedInvoice) return;

    // Validate
    const errors: Record<string, string> = {};
    if (!paymentForm.paid_amount || parseFloat(paymentForm.paid_amount) <= 0) {
      errors.paid_amount = 'Enter a valid amount';
    }
    setPaymentErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      setFormLoading(true);

      await updateInvoicePayment(selectedInvoice.id, {
        paid_amount: parseFloat(paymentForm.paid_amount),
        payment_method: paymentForm.payment_method,
        payment_reference: paymentForm.payment_reference || null,
      });

      addToast('success', 'Payment recorded successfully');
      handleCloseModal();
      fetchInvoices();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to record payment');
    } finally {
      setFormLoading(false);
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

  // Pagination
  const paginatedInvoices = invoices.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const totals = calculateTotals();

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
        <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
          Create Invoice
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Invoices',
            value: invoices.length,
            icon: FileText,
            color: 'bg-primary-50 text-primary-600',
          },
          {
            label: 'Pending',
            value: invoices.filter(i => i.payment_status === 'pending').length,
            icon: Clock,
            color: 'bg-amber-50 text-amber-600',
          },
          {
            label: 'Partially Paid',
            value: invoices.filter(i => i.payment_status === 'partial').length,
            icon: AlertCircle,
            color: 'bg-blue-50 text-blue-600',
          },
          {
            label: 'Total Revenue',
            value: formatCurrency(invoices.filter(i => i.payment_status === 'paid').reduce((sum, i) => sum + i.paid_amount, 0)),
            icon: DollarSign,
            color: 'bg-secondary-50 text-secondary-600',
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="flex items-center gap-4">
            <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center`}>
              <Icon size={24} />
            </div>
            <div>
              <p className="text-xl font-bold text-slate-800">{value}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice number or patient..."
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
          </select>
        </div>

        <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={fetchInvoices}>
          Refresh
        </Button>
      </Card>

      {/* Invoices Table */}
      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={32} className="text-primary-600 animate-spin" />
          </div>
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Receipt size={48} className="text-slate-300 mb-4" />
            <p className="text-slate-600 font-medium mb-1">No invoices found</p>
            <p className="text-slate-500 text-sm mb-4">
              {searchQuery ? 'Try adjusting your search' : 'Create an invoice to get started'}
            </p>
            <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
              Create Invoice
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Invoice #</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Patient</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Date</th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Total</th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Paid</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedInvoices.map(invoice => (
                    <tr key={invoice.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <span className="text-sm font-mono font-medium text-slate-800">{invoice.invoice_number}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 text-xs font-bold">
                              {(invoice.patient?.full_name || 'U')[0]}
                            </span>
                          </div>
                          <span className="text-sm text-slate-800">{invoice.patient?.full_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">{formatDate(invoice.created_at)}</td>
                      <td className="px-5 py-3 text-sm font-medium text-slate-800 text-right">
                        {formatCurrency(invoice.grand_total)}
                      </td>
                      <td className="px-5 py-3 text-sm text-secondary-600 text-right">
                        {formatCurrency(invoice.paid_amount)}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[invoice.payment_status]}`}>
                          {STATUS_LABELS[invoice.payment_status]}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenView(invoice)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={16} />
                          </button>
                          {invoice.payment_status !== 'paid' && invoice.payment_status !== 'refunded' && (
                            <button
                              onClick={() => handleOpenPayment(invoice)}
                              className="p-2 text-slate-400 hover:text-secondary-600 hover:bg-secondary-50 rounded-lg transition-colors"
                              title="Record Payment"
                            >
                              <DollarSign size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 text-sm rounded-lg transition-colors ${
                      currentPage === page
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
                  className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {modalMode === 'create' && 'Create Invoice'}
                {modalMode === 'view' && 'Invoice Details'}
                {modalMode === 'payment' && 'Record Payment'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {modalMode === 'view' && selectedInvoice ? (
                <div className="flex flex-col gap-6">
                  {/* Invoice Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-slate-800">{selectedInvoice.invoice_number}</p>
                      <p className="text-sm text-slate-500">Created {formatDate(selectedInvoice.created_at)}</p>
                    </div>
                    <span className={`px-3 py-1.5 rounded-full text-sm font-semibold ${STATUS_COLORS[selectedInvoice.payment_status]}`}>
                      {STATUS_LABELS[selectedInvoice.payment_status]}
                    </span>
                  </div>

                  {/* Patient Info */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase mb-2 flex items-center gap-2">
                      <User size={14} /> Patient
                    </p>
                    <p className="font-semibold text-slate-800">{selectedInvoice.patient?.full_name}</p>
                    <p className="text-sm text-slate-500">MRN: {selectedInvoice.patient?.mrn}</p>
                  </div>

                  {/* Invoice Items */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Description</th>
                          <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-4 py-3 text-sm text-slate-700">Consultation Fee</td>
                          <td className="px-4 py-3 text-sm text-slate-800 text-right">{selectedInvoice.consultation_fee?.toLocaleString() || 0}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm text-slate-700">Medication Charges</td>
                          <td className="px-4 py-3 text-sm text-slate-800 text-right">{selectedInvoice.medication_charges?.toLocaleString() || 0}</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-sm text-slate-700">Other Charges</td>
                          <td className="px-4 py-3 text-sm text-slate-800 text-right">{selectedInvoice.other_charges?.toLocaleString() || 0}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="text-slate-800">{formatCurrency(selectedInvoice.total_amount)}</span>
                    </div>
                    {selectedInvoice.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Discount</span>
                        <span className="text-danger-600">-{formatCurrency(selectedInvoice.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                      <span className="text-slate-800">Grand Total</span>
                      <span className="text-slate-800">{formatCurrency(selectedInvoice.grand_total)}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-2">
                      <span className="text-secondary-600">Amount Paid</span>
                      <span className="text-secondary-600 font-medium">{formatCurrency(selectedInvoice.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-slate-700">Balance Due</span>
                      <span className="text-slate-800">{formatCurrency(selectedInvoice.grand_total - selectedInvoice.paid_amount)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  {selectedInvoice.payment_status !== 'paid' && selectedInvoice.payment_status !== 'refunded' && (
                    <Button fullWidth icon={<DollarSign size={16} />} onClick={() => handleOpenPayment(selectedInvoice)}>
                      Record Payment
                    </Button>
                  )}
                </div>
              ) : modalMode === 'payment' && selectedInvoice ? (
                <form onSubmit={handlePaymentSubmit} className="flex flex-col gap-5">
                  {/* Payment Info */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-slate-600">Invoice Total</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(selectedInvoice.grand_total)}</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-slate-600">Already Paid</span>
                      <span className="text-secondary-600">{formatCurrency(selectedInvoice.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                      <span className="text-slate-800">Remaining Balance</span>
                      <span className="text-primary-600">{formatCurrency(selectedInvoice.grand_total - selectedInvoice.paid_amount)}</span>
                    </div>
                  </div>

                  {/* Amount */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Payment Amount <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={paymentForm.paid_amount}
                      onChange={e => setPaymentForm(prev => ({ ...prev, paid_amount: e.target.value }))}
                      min="0"
                      max={selectedInvoice.grand_total - selectedInvoice.paid_amount}
                      step="100"
                      className={`w-full px-3 py-2 text-sm border rounded-lg ${
                        paymentErrors.paid_amount ? 'border-danger-400' : 'border-slate-200'
                      }`}
                      placeholder="Enter amount"
                    />
                    {paymentErrors.paid_amount && (
                      <p className="text-xs text-danger-500 mt-1">{paymentErrors.paid_amount}</p>
                    )}
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment Method</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PAYMENT_METHODS.map(method => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentForm(prev => ({ ...prev, payment_method: method }))}
                          className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-colors ${
                            paymentForm.payment_method === method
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

                  {/* Reference */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Reference (Optional)</label>
                    <input
                      type="text"
                      value={paymentForm.payment_reference}
                      onChange={e => setPaymentForm(prev => ({ ...prev, payment_reference: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      placeholder="Transaction ID, receipt number, etc."
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button type="submit" fullWidth loading={formLoading}>
                      Record Payment
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  {/* Patient Select */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Patient <span className="text-danger-500">*</span>
                    </label>
                    <select
                      value={formData.patient_id}
                      onChange={e => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg ${
                        formErrors.patient_id ? 'border-danger-400' : 'border-slate-200'
                      }`}
                    >
                      <option value="">Select patient...</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.full_name} ({p.mrn})</option>
                      ))}
                    </select>
                    {formErrors.patient_id && <p className="text-xs text-danger-500 mt-1">{formErrors.patient_id}</p>}
                  </div>

                  {/* Doctor Select */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Doctor
                    </label>
                    <select
                      value={formData.doctor_id || ''}
                      onChange={e => {
                        const doctorId = e.target.value;
                        const selectedDoctor = doctors.find(d => d.id === doctorId);
                        setFormData(prev => ({
                          ...prev,
                          doctor_id: doctorId,
                          consultation_fee: selectedDoctor ? String(selectedDoctor.consultation_fee || 0) : prev.consultation_fee,
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    >
                      <option value="">Select doctor (optional)...</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.full_name} - {d.specialization}</option>
                      ))}
                    </select>
                  </div>

                  {/* Fees */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Consultation Fee</label>
                      <input
                        type="number"
                        value={formData.consultation_fee}
                        onChange={e => setFormData(prev => ({ ...prev, consultation_fee: e.target.value }))}
                        min="0"
                        step="100"
                        className={`w-full px-3 py-2 text-sm border rounded-lg ${
                          formErrors.consultation_fee ? 'border-danger-400' : 'border-slate-200'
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
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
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
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  {/* Discount */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Discount (if any)</label>
                    <input
                      type="number"
                      value={formData.discount}
                      onChange={e => setFormData(prev => ({ ...prev, discount: e.target.value }))}
                      min="0"
                      step="100"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      placeholder="0"
                    />
                  </div>

                  {/* Summary */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase mb-2">Invoice Summary</p>
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Subtotal</span>
                        <span className="text-slate-800">{formatCurrency(totals.subtotal)}</span>
                      </div>
                      {totals.discount > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Discount</span>
                          <span className="text-danger-600">-{formatCurrency(totals.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                        <span className="text-slate-800">Grand Total</span>
                        <span className="text-slate-800">{formatCurrency(totals.grandTotal)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (Optional)</label>
                    <textarea
                      value={formData.notes}
                      onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                      placeholder="Additional notes, invoice details..."
                    />
                  </div>

                  {/* Submit */}
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button type="submit" fullWidth loading={formLoading}>
                      Create Invoice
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
