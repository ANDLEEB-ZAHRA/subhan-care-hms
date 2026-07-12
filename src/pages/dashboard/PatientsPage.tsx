import { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Phone,
  Mail,
  MapPin,
  Heart,
  AlertCircle,
  Loader2,
  Filter,
  Download,
  RefreshCw,
  UserX,
  UserCheck,
  FileText,
  Calendar,
  Receipt,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getPatients,
  getPatient,
  createPatient,
  updatePatient,
  softDeletePatient,
  restorePatient,
} from '../../services/hospitalService';
import type { Patient, PatientFormData, Gender, BloodGroup } from '../../types';
import { getErrorMessage } from '../../utils';

const GENDER_OPTIONS: Gender[] = ['male', 'female', 'other'];
const BLOOD_GROUP_OPTIONS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ITEMS_PER_PAGE = 10;

export default function PatientsPage() {
  const { toasts, addToast, removeToast } = useToast();

  // State
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<PatientFormData>({
    full_name: '',
    cnic: '',
    phone: '',
    email: '',
    date_of_birth: '',
    gender: 'male',
    blood_group: '',
    address: '',
    emergency_contact: '',
    allergies: '',
    medical_history: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Calculate total pages
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  // Fetch patients
  const fetchPatients = async () => {
    try {
      setLoading(true);
      const { data, count } = await getPatients({
        search: searchQuery,
        isActive: statusFilter === 'all' ? undefined : statusFilter === 'active',
        limit: ITEMS_PER_PAGE,
        offset: (currentPage - 1) * ITEMS_PER_PAGE,
      });
      setPatients(data);
      setTotalCount(count);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [searchQuery, statusFilter, currentPage]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Form handlers
  const resetForm = () => {
    setFormData({
      full_name: '',
      cnic: '',
      phone: '',
      email: '',
      date_of_birth: '',
      gender: 'male',
      blood_group: '',
      address: '',
      emergency_contact: '',
      allergies: '',
      medical_history: '',
    });
    setFormErrors({});
  };

  const handleOpenCreate = () => {
    resetForm();
    setModalMode('create');
    setSelectedPatient(null);
    setShowModal(true);
  };

  const handleOpenEdit = (patient: Patient) => {
    setFormData({
      full_name: patient.full_name,
      cnic: patient.cnic || '',
      phone: patient.phone || '',
      email: patient.email || '',
      date_of_birth: patient.date_of_birth || '',
      gender: patient.gender || 'male',
      blood_group: patient.blood_group || '',
      address: patient.address || '',
      emergency_contact: patient.emergency_contact || '',
      allergies: (patient.allergies || []).join(', '),
      medical_history: patient.medical_history || '',
    });
    setSelectedPatient(patient);
    setModalMode('edit');
    setShowModal(true);
  };

  const handleOpenView = (patient: Patient) => {
    setSelectedPatient(patient);
    setModalMode('view');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedPatient(null);
    resetForm();
  };

  // CNIC validation
  const validateCNIC = (cnic: string): boolean => {
    if (!cnic) return true; // Optional
    const cnicRegex = /^\d{5}-?\d{7}-?\d{1}$/;
    return cnicRegex.test(cnic.replace(/-/g, ''));
  };

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.full_name.trim()) {
      errors.full_name = 'Full name is required';
    } else if (formData.full_name.trim().length < 3) {
      errors.full_name = 'Name must be at least 3 characters';
    }

    if (formData.cnic && !validateCNIC(formData.cnic)) {
      errors.cnic = 'Invalid CNIC format (e.g., 35201-1234567-1)';
    }

    if (formData.phone && !/^\+?[\d\s-]{10,15}$/.test(formData.phone)) {
      errors.phone = 'Invalid phone number';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }

    if (formData.date_of_birth) {
      const dob = new Date(formData.date_of_birth);
      const today = new Date();
      if (dob > today) {
        errors.date_of_birth = 'Date of birth cannot be in the future';
      }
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

      if (modalMode === 'create') {
        const newPatient = await createPatient(formData);
        addToast('success', `Patient registered successfully. MRN: ${newPatient.mrn}`);
      } else if (modalMode === 'edit' && selectedPatient) {
        await updatePatient(selectedPatient.id, formData);
        addToast('success', 'Patient updated successfully');
      }

      handleCloseModal();
      fetchPatients();
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to save patient'));
    } finally {
      setFormLoading(false);
    }
  };

  // Soft delete
  const handleSoftDelete = async (patient: Patient) => {
    if (!confirm(`Deactivate patient ${patient.full_name}? This can be undone later.`)) return;

    try {
      await softDeletePatient(patient.id);
      addToast('success', 'Patient deactivated successfully');
      fetchPatients();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to deactivate patient');
    }
  };

  // Restore
  const handleRestore = async (patient: Patient) => {
    try {
      await restorePatient(patient.id);
      addToast('success', 'Patient restored successfully');
      fetchPatients();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to restore patient');
    }
  };

  // Form field change
  const handleFieldChange = (field: keyof PatientFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Format date for display
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate age from DOB
  const calculateAge = (dob: string | null) => {
    if (!dob) return '-';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return `${age} yrs`;
  };

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users size={28} className="text-primary-600" />
            Patient Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Register and manage patient records
          </p>
        </div>
        <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
          Register Patient
        </Button>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, MRN, CNIC, phone..."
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
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
          >
            <option value="all">All Patients</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <Button
          variant="ghost"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={fetchPatients}
        >
          Refresh
        </Button>
      </Card>

      {/* Patients Table */}
      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={32} className="text-primary-600 animate-spin" />
          </div>
        ) : patients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Users size={48} className="text-slate-300 mb-4" />
            <p className="text-slate-600 font-medium mb-1">No patients found</p>
            <p className="text-slate-500 text-sm mb-4">
              {searchQuery ? 'Try adjusting your search criteria' : 'Register a new patient to get started'}
            </p>
            <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
              Register Patient
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Patient</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">MRN</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Contact</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Age/Gender</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map(patient => (
                    <tr key={patient.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-700 text-sm font-bold">
                              {patient.full_name[0].toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-800">{patient.full_name}</p>
                            {patient.blood_group && (
                              <p className="text-xs text-slate-400">Blood: {patient.blood_group}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm font-mono text-slate-600">{patient.mrn}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-0.5">
                          {patient.phone && (
                            <p className="text-sm text-slate-600 flex items-center gap-1">
                              <Phone size={12} /> {patient.phone}
                            </p>
                          )}
                          {patient.email && (
                            <p className="text-xs text-slate-400 flex items-center gap-1">
                              <Mail size={10} /> {patient.email}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-600">
                          {calculateAge(patient.date_of_birth)}
                          {patient.gender && (
                            <span className="text-xs text-slate-400 ml-1">
                              / {patient.gender.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          patient.is_active
                            ? 'bg-secondary-100 text-secondary-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {patient.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenView(patient)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(patient)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          {patient.is_active ? (
                            <button
                              onClick={() => handleSoftDelete(patient)}
                              className="p-2 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                              title="Deactivate"
                            >
                              <UserX size={16} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRestore(patient)}
                              className="p-2 text-slate-400 hover:text-secondary-600 hover:bg-secondary-50 rounded-lg transition-colors"
                              title="Restore"
                            >
                              <UserCheck size={16} />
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
            <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} patients
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 text-sm rounded-lg transition-colors ${
                        currentPage === pageNum
                          ? 'bg-primary-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {modalMode === 'create' && 'Register New Patient'}
                {modalMode === 'edit' && 'Edit Patient'}
                {modalMode === 'view' && 'Patient Details'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {modalMode === 'view' && selectedPatient ? (
                <div className="flex flex-col gap-6">
                  {/* Patient Header */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-700 text-2xl font-bold">
                        {selectedPatient.full_name[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-slate-800">{selectedPatient.full_name}</h3>
                      <p className="text-slate-500 text-sm">MRN: {selectedPatient.mrn}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-semibold ${
                        selectedPatient.is_active
                          ? 'bg-secondary-100 text-secondary-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {selectedPatient.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">CNIC</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.cnic || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Date of Birth</p>
                      <p className="text-sm font-medium text-slate-800">
                        {formatDate(selectedPatient.date_of_birth)} ({calculateAge(selectedPatient.date_of_birth)})
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Gender</p>
                      <p className="text-sm font-medium text-slate-800 capitalize">{selectedPatient.gender || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Blood Group</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.blood_group || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Phone</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.phone || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Email</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.email || '-'}</p>
                    </div>
                  </div>

                  {/* Address & Emergency */}
                  <div className="flex flex-col gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Address</p>
                      <p className="text-sm text-slate-800">{selectedPatient.address || '-'}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Emergency Contact</p>
                      <p className="text-sm text-slate-800">{selectedPatient.emergency_contact || '-'}</p>
                    </div>
                  </div>

                  {/* Allergies */}
                  <div className="p-4 bg-danger-50 border border-danger-100 rounded-lg">
                    <p className="text-xs text-danger-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <AlertCircle size={14} /> Known Allergies
                    </p>
                    {selectedPatient.allergies && selectedPatient.allergies.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedPatient.allergies.map((allergy, i) => (
                          <span key={i} className="px-2 py-1 bg-danger-100 text-danger-700 text-xs rounded-full">
                            {allergy}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No known allergies</p>
                    )}
                  </div>

                  {/* Medical History */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Heart size={14} /> Medical History
                    </p>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap">
                      {selectedPatient.medical_history || 'No medical history recorded'}
                    </p>
                  </div>

                  {/* Registration Info */}
                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-400">
                    <p>Registered: {formatDate(selectedPatient.created_at)}</p>
                    <p>Last Updated: {formatDate(selectedPatient.updated_at)}</p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      fullWidth
                      icon={<Edit2 size={16} />}
                      onClick={() => handleOpenEdit(selectedPatient)}
                    >
                      Edit Patient
                    </Button>
                    {selectedPatient.is_active ? (
                      <Button
                        variant="danger"
                        fullWidth
                        icon={<UserX size={16} />}
                        onClick={() => {
                          handleCloseModal();
                          handleSoftDelete(selectedPatient);
                        }}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        fullWidth
                        icon={<UserCheck size={16} />}
                        onClick={() => {
                          handleCloseModal();
                          handleRestore(selectedPatient);
                        }}
                      >
                        Restore
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  {/* Full Name */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Full Name <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={e => handleFieldChange('full_name', e.target.value)}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                        formErrors.full_name ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                      }`}
                      placeholder="Enter patient's full name"
                    />
                    {formErrors.full_name && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.full_name}</p>
                    )}
                  </div>

                  {/* CNIC & Phone */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">CNIC</label>
                      <input
                        type="text"
                        value={formData.cnic}
                        onChange={e => handleFieldChange('cnic', e.target.value)}
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                          formErrors.cnic ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                        placeholder="35201-1234567-1"
                      />
                      {formErrors.cnic && (
                        <p className="text-xs text-danger-500 mt-1">{formErrors.cnic}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={e => handleFieldChange('phone', e.target.value)}
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                          formErrors.phone ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                        placeholder="+92 300 1234567"
                      />
                      {formErrors.phone && (
                        <p className="text-xs text-danger-500 mt-1">{formErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={e => handleFieldChange('email', e.target.value)}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                        formErrors.email ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                      }`}
                      placeholder="patient@example.com"
                    />
                    {formErrors.email && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.email}</p>
                    )}
                  </div>

                  {/* DOB, Gender, Blood Group */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Date of Birth</label>
                      <input
                        type="date"
                        value={formData.date_of_birth}
                        onChange={e => handleFieldChange('date_of_birth', e.target.value)}
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                          formErrors.date_of_birth ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      />
                      {formErrors.date_of_birth && (
                        <p className="text-xs text-danger-500 mt-1">{formErrors.date_of_birth}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Gender</label>
                      <select
                        value={formData.gender}
                        onChange={e => handleFieldChange('gender', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      >
                        {GENDER_OPTIONS.map(g => (
                          <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Blood Group</label>
                      <select
                        value={formData.blood_group}
                        onChange={e => handleFieldChange('blood_group', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      >
                        <option value="">Select</option>
                        {BLOOD_GROUP_OPTIONS.map(bg => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Address</label>
                    <textarea
                      value={formData.address}
                      onChange={e => handleFieldChange('address', e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none"
                      placeholder="Complete address"
                    />
                  </div>

                  {/* Emergency Contact */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Emergency Contact</label>
                    <input
                      type="text"
                      value={formData.emergency_contact}
                      onChange={e => handleFieldChange('emergency_contact', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      placeholder="Name and phone number"
                    />
                  </div>

                  {/* Allergies */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Known Allergies
                    </label>
                    <input
                      type="text"
                      value={formData.allergies}
                      onChange={e => handleFieldChange('allergies', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      placeholder="Comma separated (e.g., Penicillin, Aspirin)"
                    />
                    <p className="text-xs text-slate-400 mt-1">Separate multiple allergies with commas</p>
                  </div>

                  {/* Medical History */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Medical History</label>
                    <textarea
                      value={formData.medical_history}
                      onChange={e => handleFieldChange('medical_history', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none"
                      placeholder="Previous conditions, surgeries, chronic diseases..."
                    />
                  </div>

                  {/* Submit */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={handleCloseModal}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      fullWidth
                      loading={formLoading}
                      icon={formLoading ? <Loader2 size={16} className="animate-spin" /> : undefined}
                    >
                      {modalMode === 'create' ? 'Register Patient' : 'Save Changes'}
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
