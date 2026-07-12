import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Pill,
  Search,
  Plus,
  X,
  Eye,
  CheckCircle,
  Clock,
  FileText,
  Loader2,
  Filter,
  RefreshCw,
  Trash2,
  User,
  Stethoscope,
  Calendar,
  ClipboardList,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import { createNotification } from '../../services/hospitalService';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PrescriptionStatus = 'pending' | 'dispensed';

function dbStatusToUi(isDispensed: boolean | null | undefined): PrescriptionStatus {
  return isDispensed ? 'dispensed' : 'pending';
}
type StatusFilter = 'all' | PrescriptionStatus;

interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

interface PrescriptionPatient {
  id: string;
  full_name: string | null;
  mrn: string | null;
}

interface PrescriptionDoctor {
  id: string;
  specialization: string | null;
  profile: { full_name: string | null } | null;
}

interface Prescription {
  id: string;
  is_dispensed: boolean | null;
  notes: string | null;
  created_at: string;
  dispensed_at: string | null;
  patient: PrescriptionPatient | null;
  doctor: PrescriptionDoctor | null;
  medications: Medication[] | null;
  diagnosis: string | null;
}

interface PatientOption {
  id: string;
  full_name: string | null;
  mrn: string | null;
}

interface MedicationRow {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

const FREQUENCY_OPTIONS = [
  'once daily',
  'twice daily',
  'thrice daily',
  'as needed',
];

const EMPTY_MEDICATION: Omit<MedicationRow, 'id'> = {
  name: '',
  dosage: '',
  frequency: 'once daily',
  duration: '',
  instructions: '',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function makeMedicationRow(): MedicationRow {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, ...EMPTY_MEDICATION };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function PrescriptionsPage() {
  const { profile } = useAuth();
  const { toasts, addToast, removeToast } = useToast();

  // Data state
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // View modal state
  const [viewing, setViewing] = useState<Prescription | null>(null);
  const [dispensing, setDispensing] = useState(false);

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicationRows, setMedicationRows] = useState<MedicationRow[]>([makeMedicationRow()]);
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const userRole = profile?.role;
  const isDoctor = userRole === 'doctor';
  const isPharmacist = userRole === 'pharmacist';
  const isAdmin = userRole === 'admin';
  const canCreate = isDoctor || isAdmin;
  const canDispense = isPharmacist || isAdmin;
  const canDelete = isDoctor || isAdmin;

  // -------------------------------------------------------------------------
  // Data fetching
  // -------------------------------------------------------------------------

  const fetchPrescriptions = useCallback(async () => {
    try {
      setLoading(true);

      const { data: prescriptionsData, error: prescriptionsError } = await supabase
        .from('prescriptions')
        .select(`
          id, 
          is_dispensed, 
          notes, 
          created_at, 
          dispensed_at,
          medications,
          diagnosis,
          patient_id,
          doctor_id
        `)
        .order('created_at', { ascending: false });

      if (prescriptionsError) throw prescriptionsError;

      if (!prescriptionsData || prescriptionsData.length === 0) {
        setPrescriptions([]);
        setLoading(false);
        return;
      }

      // Get all patient IDs
      const patientIds = prescriptionsData.map(p => p.patient_id).filter(Boolean);
      const doctorIds = prescriptionsData.map(p => p.doctor_id).filter(Boolean);

      // Fetch patients
      let patientsMap = new Map();
      if (patientIds.length > 0) {
        const { data: patientsData, error: patientsError } = await supabase
          .from('patients')
          .select('id, full_name, mrn')
          .in('id', patientIds);

        if (!patientsError && patientsData) {
          patientsData.forEach(p => patientsMap.set(p.id, p));
        }
      }

      // Fetch doctors with profiles
      let doctorsMap = new Map();
      if (doctorIds.length > 0) {
        const { data: doctorsData, error: doctorsError } = await supabase
          .from('doctors')
          .select('id, specialization, profile_id')
          .in('id', doctorIds);

        if (!doctorsError && doctorsData) {
          const profileIds = doctorsData.map(d => d.profile_id).filter(Boolean);

          let profilesMap = new Map();
          if (profileIds.length > 0) {
            const { data: profilesData, error: profilesError } = await supabase
              .from('profiles')
              .select('id, full_name')
              .in('id', profileIds);

            if (!profilesError && profilesData) {
              profilesData.forEach(p => profilesMap.set(p.id, p));
            }
          }

          doctorsData.forEach(d => {
            doctorsMap.set(d.id, {
              ...d,
              profile: d.profile_id ? profilesMap.get(d.profile_id) || null : null
            });
          });
        }
      }

      const transformedData: Prescription[] = prescriptionsData.map((item: any) => ({
        ...item,
        patient: item.patient_id ? patientsMap.get(item.patient_id) || null : null,
        doctor: item.doctor_id ? doctorsMap.get(item.doctor_id) || null : null,
        medications: item.medications || [],
        diagnosis: item.diagnosis || 'No diagnosis'
      }));

      setPrescriptions(transformedData);
    } catch (err) {
      console.error('Error fetching prescriptions:', err);
      addToast('error', err instanceof Error ? err.message : 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const fetchPatients = useCallback(async () => {
    try {
      setPatientsLoading(true);
      const { data, error } = await supabase
        .from('patients')
        .select('id, full_name, mrn')
        .eq('is_active', true)
        .order('full_name', { ascending: true });

      if (error) throw error;
      setPatients((data ?? []) as PatientOption[]);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load patients');
    } finally {
      setPatientsLoading(false);
    }
  }, [addToast]);

  // -------------------------------------------------------------------------
  // Derived / memoised values
  // -------------------------------------------------------------------------

  const summary = useMemo(() => {
    let pending = 0;
    let dispensed = 0;
    let today = 0;

    for (const rx of prescriptions) {
      const s = dbStatusToUi(rx.is_dispensed);
      if (s === 'pending') pending++;
      else if (s === 'dispensed') dispensed++;
      if (isToday(rx.created_at)) today++;
    }

    return {
      total: prescriptions.length,
      pending,
      dispensed,
      today,
    };
  }, [prescriptions]);

  const filteredPrescriptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return prescriptions.filter(rx => {
      const s = dbStatusToUi(rx.is_dispensed);
      if (statusFilter !== 'all' && s !== statusFilter) return false;

      if (query) {
        const name = (rx.patient?.full_name ?? '').toLowerCase();
        const mrn = (rx.patient?.mrn ?? '').toLowerCase();
        const doctorName = (rx.doctor?.profile?.full_name ?? '').toLowerCase();
        if (!name.includes(query) && !mrn.includes(query) && !doctorName.includes(query)) return false;
      }

      return true;
    });
  }, [prescriptions, searchQuery, statusFilter]);

  // -------------------------------------------------------------------------
  // Create form handlers
  // -------------------------------------------------------------------------

  const handleOpenCreate = () => {
    setSelectedPatientId('');
    setDiagnosis('');
    setMedicationRows([makeMedicationRow()]);
    setNotes('');
    setFormErrors({});
    setShowCreateModal(true);
    if (patients.length === 0) {
      fetchPatients();
    }
  };

  const handleCloseCreate = () => {
    setShowCreateModal(false);
    setSelectedPatientId('');
    setDiagnosis('');
    setMedicationRows([makeMedicationRow()]);
    setNotes('');
    setFormErrors({});
  };

  const handleAddMedicationRow = () => {
    setMedicationRows(prev => [...prev, makeMedicationRow()]);
  };

  const handleRemoveMedicationRow = (rowId: string) => {
    setMedicationRows(prev => (prev.length === 1 ? prev : prev.filter(r => r.id !== rowId)));
  };

  const handleMedicationChange = (rowId: string, field: keyof MedicationRow, value: string) => {
    setMedicationRows(prev =>
      prev.map(row => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
    if (formErrors[rowId]) {
      setFormErrors(prev => ({ ...prev, [rowId]: '' }));
    }
  };

  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!selectedPatientId) {
      errors.patient = 'Please select a patient';
    }

    if (!diagnosis.trim()) {
      errors.diagnosis = 'Please enter a diagnosis';
    }

    const cleanRows = medicationRows.filter(r => r.name.trim());
    if (cleanRows.length === 0) {
      errors.medications = 'Add at least one medication';
    }

    cleanRows.forEach(row => {
      if (!row.name.trim()) {
        errors[row.id] = 'Medicine name is required';
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCreateForm()) return;
    if (!profile) {
      addToast('error', 'User profile not found');
      return;
    }

    try {
      setCreating(true);

      // Get doctor record
      let doctorId = null;

      if (isAdmin) {
        // Admin can select a doctor from a dropdown or use their own ID
        // For now, we'll use the first available doctor
        const { data: doctorsData, error: doctorsError } = await supabase
          .from('doctors')
          .select('id')
          .limit(1);

        if (doctorsError) throw doctorsError;
        if (!doctorsData || doctorsData.length === 0) {
          addToast('error', 'No doctor available to assign this prescription');
          setCreating(false);
          return;
        }
        doctorId = doctorsData[0].id;
      } else if (isDoctor) {
        const { data: doctorData, error: doctorError } = await supabase
          .from('doctors')
          .select('id')
          .eq('profile_id', profile.id)
          .maybeSingle();

        if (doctorError) {
          console.error('Doctor fetch error:', doctorError);
          addToast('error', 'Failed to find doctor profile');
          setCreating(false);
          return;
        }

        if (!doctorData) {
          addToast('error', 'No doctor profile linked to your account. Contact an admin.');
          setCreating(false);
          return;
        }
        doctorId = doctorData.id;
      }

      if (!doctorId) {
        addToast('error', 'Could not determine doctor for this prescription');
        setCreating(false);
        return;
      }

      // Prepare medications
      const medicationsArray = medicationRows
        .filter(r => r.name.trim())
        .map(r => ({
          name: r.name.trim(),
          dosage: r.dosage.trim(),
          frequency: r.frequency,
          duration: r.duration.trim(),
          instructions: r.instructions.trim() || '',
        }));

      if (medicationsArray.length === 0) {
        addToast('error', 'Please add at least one medication with a name');
        setCreating(false);
        return;
      }

      // Prepare data
      const prescriptionData = {
        patient_id: selectedPatientId,
        doctor_id: doctorId,
        appointment_id: null,
        medications: medicationsArray,
        diagnosis: diagnosis.trim(),
        notes: notes.trim() || null,
        is_dispensed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log('Creating prescription:', prescriptionData);

      // Insert into database
      const { data, error } = await supabase
        .from('prescriptions')
        .insert([prescriptionData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        addToast('error', `Failed to create prescription: ${error.message}`);
        setCreating(false);
        return;
      }

      console.log('Prescription created:', data);

      addToast('success', 'Prescription created successfully!');
      handleCloseCreate();
      fetchPrescriptions();
    } catch (err) {
      console.error('Error creating prescription:', err);
      addToast('error', err instanceof Error ? err.message : 'Failed to create prescription');
    } finally {
      setCreating(false);
    }
  };

  // -------------------------------------------------------------------------
  // Dispense handler
  // -------------------------------------------------------------------------

  const handleDispense = async (rx: Prescription) => {
    if (!profile) {
      addToast('error', 'User profile not found');
      return;
    }

    try {
      setDispensing(true);

      const { error } = await supabase
        .from('prescriptions')
        .update({
          is_dispensed: true,
          dispensed_at: new Date().toISOString(),
          dispensed_by: profile.id,
        })
        .eq('id', rx.id);

      if (error) throw error;

      const patientName = rx.patient?.full_name ?? 'patient';
      await createNotification({
        title: 'Prescription Dispensed',
        message: `Prescription for ${patientName} has been dispensed`,
        type: 'system',
      }).catch(() => { });

      addToast('success', 'Prescription dispensed successfully');
      setViewing(null);
      fetchPrescriptions();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to dispense prescription');
    } finally {
      setDispensing(false);
    }
  };

  // -------------------------------------------------------------------------
  // Delete handler
  // -------------------------------------------------------------------------

  const handleDelete = async (rx: Prescription) => {
    if (!confirm('Are you sure you want to delete this prescription?')) return;

    try {
      const { error } = await supabase
        .from('prescriptions')
        .delete()
        .eq('id', rx.id);

      if (error) throw error;

      addToast('success', 'Prescription deleted successfully');
      setViewing(null);
      fetchPrescriptions();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete prescription');
    }
  };

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const renderStatusBadge = (status: PrescriptionStatus) => {
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
          <Clock size={12} />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
        <CheckCircle size={12} />
        Dispensed
      </span>
    );
  };

  const renderMedicationCount = (count: number) => (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700">
      <Pill size={12} />
      {count} {count === 1 ? 'item' : 'items'}
    </span>
  );

  // -------------------------------------------------------------------------
  // Summary card component
  // -------------------------------------------------------------------------

  const SummaryCard = ({
    icon,
    label,
    value,
    color,
    bgColor,
  }: {
    icon: React.ReactNode;
    label: string;
    value: number;
    color: string;
    bgColor: string;
  }) => (
    <Card className="relative overflow-hidden">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center`}>
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
        </div>
      </div>
    </Card>
  );

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Pill size={28} className="text-primary-600" />
            Prescriptions
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage and track patient prescriptions
          </p>
        </div>
        {canCreate && (
          <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
            New Prescription
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          icon={<FileText size={24} className="text-primary-600" />}
          label="Total Prescriptions"
          value={summary.total}
          color="text-primary-700"
          bgColor="bg-primary-100"
        />
        <SummaryCard
          icon={<Clock size={24} className="text-amber-600" />}
          label="Pending"
          value={summary.pending}
          color="text-amber-700"
          bgColor="bg-amber-100"
        />
        <SummaryCard
          icon={<CheckCircle size={24} className="text-green-600" />}
          label="Dispensed"
          value={summary.dispensed}
          color="text-green-700"
          bgColor="bg-green-100"
        />
        <SummaryCard
          icon={<Calendar size={24} className="text-secondary-600" />}
          label="Today's"
          value={summary.today}
          color="text-secondary-700"
          bgColor="bg-secondary-100"
        />
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by patient, doctor or MRN..."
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
            onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="dispensed">Dispensed</option>
          </select>
        </div>

        <Button
          variant="ghost"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={fetchPrescriptions}
        >
          Refresh
        </Button>
      </Card>

      {/* Prescriptions Table */}
      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={32} className="text-primary-600 animate-spin" />
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Pill size={48} className="text-slate-300 mb-4" />
            <p className="text-slate-600 font-medium mb-1">No prescriptions found</p>
            <p className="text-slate-500 text-sm mb-4">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : canCreate
                  ? 'Create a new prescription to get started'
                  : 'Prescriptions will appear here'}
            </p>
            {canCreate && (
              <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
                New Prescription
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">ID</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Patient</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Doctor</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Diagnosis</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Medications</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Created</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPrescriptions.map(rx => {
                  const medCount = Array.isArray(rx.medications) ? rx.medications.length : 0;
                  return (
                    <tr key={rx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <span className="text-xs font-mono text-slate-500">
                          #{rx.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-primary-100 text-primary-700">
                            <User size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-800">
                              {rx.patient?.full_name ?? 'Unknown'}
                            </p>
                            {rx.patient?.mrn && (
                              <p className="text-xs text-slate-400">MRN: {rx.patient.mrn}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-secondary-100 text-secondary-700">
                            <Stethoscope size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-800">
                              {rx.doctor?.profile?.full_name ?? 'Unknown'}
                            </p>
                            {rx.doctor?.specialization && (
                              <p className="text-xs text-slate-400">{rx.doctor.specialization}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-600 max-w-[150px] truncate block">
                          {rx.diagnosis || 'No diagnosis'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {renderMedicationCount(medCount)}
                      </td>
                      <td className="px-5 py-4">
                        {renderStatusBadge(dbStatusToUi(rx.is_dispensed))}
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-600">
                          {formatDate(rx.created_at)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewing(rx)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View details"
                          >
                            <Eye size={16} />
                          </button>
                          {canDispense && dbStatusToUi(rx.is_dispensed) === 'pending' && (
                            <button
                              onClick={() => handleDispense(rx)}
                              className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Dispense"
                            >
                              <CheckCircle size={16} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(rx)}
                              className="p-2 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* View Details Modal - Same as before */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setViewing(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <ClipboardList size={20} className="text-primary-600" />
                Prescription Details
              </h2>
              <button
                onClick={() => setViewing(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Patient</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {viewing.patient?.full_name ?? 'Unknown'}
                  </p>
                  {viewing.patient?.mrn && (
                    <p className="text-xs text-slate-500">MRN: {viewing.patient.mrn}</p>
                  )}
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Doctor</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {viewing.doctor?.profile?.full_name ?? 'Unknown'}
                  </p>
                  {viewing.doctor?.specialization && (
                    <p className="text-xs text-slate-500">{viewing.doctor.specialization}</p>
                  )}
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Created</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {formatDateTime(viewing.created_at)}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Status</p>
                  <div className="mt-1">{renderStatusBadge(dbStatusToUi(viewing.is_dispensed))}</div>
                </div>
                <div className="sm:col-span-2 p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Diagnosis</p>
                  <p className="text-sm font-semibold text-slate-800">{viewing.diagnosis || 'No diagnosis'}</p>
                </div>
              </div>

              {dbStatusToUi(viewing.is_dispensed) === 'dispensed' && viewing.dispensed_at && (
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle size={16} className="text-green-600" />
                  <p className="text-sm text-green-800">
                    Dispensed on {formatDateTime(viewing.dispensed_at)}
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Pill size={16} className="text-primary-600" />
                  Medications
                  <span className="text-xs font-normal text-slate-400">
                    ({Array.isArray(viewing.medications) ? viewing.medications.length : 0})
                  </span>
                </h3>

                {Array.isArray(viewing.medications) && viewing.medications.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {viewing.medications.map((med, idx) => (
                      <div key={idx} className="p-4 border border-slate-200 rounded-lg">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm font-semibold text-slate-800">
                            {idx + 1}. {med.name || 'Unnamed medication'}
                          </p>
                          {med.dosage && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700 whitespace-nowrap">
                              {med.dosage}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                          {med.frequency && (
                            <p>
                              <span className="font-medium text-slate-500">Frequency:</span>{' '}
                              <span className="capitalize">{med.frequency}</span>
                            </p>
                          )}
                          {med.duration && (
                            <p>
                              <span className="font-medium text-slate-500">Duration:</span> {med.duration}
                            </p>
                          )}
                        </div>
                        {med.instructions && (
                          <p className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-100">
                            <span className="font-medium text-slate-500">Instructions:</span>{' '}
                            {med.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic">No medications recorded</p>
                )}
              </div>

              {viewing.notes && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Notes</h3>
                  <p className="text-sm text-slate-600 p-3 bg-slate-50 rounded-lg">
                    {viewing.notes}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={() => setViewing(null)}
                >
                  Close
                </Button>
                {canDispense && dbStatusToUi(viewing.is_dispensed) === 'pending' && (
                  <Button
                    type="button"
                    fullWidth
                    loading={dispensing}
                    icon={dispensing ? undefined : <CheckCircle size={16} />}
                    onClick={() => handleDispense(viewing)}
                  >
                    Dispense Prescription
                  </Button>
                )}
                {canDelete && (
                  <Button
                    type="button"
                    variant="danger"
                    icon={<Trash2 size={16} />}
                    onClick={() => handleDelete(viewing)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Prescription Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseCreate} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Plus size={20} className="text-primary-600" />
                New Prescription
              </h2>
              <button
                onClick={handleCloseCreate}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePrescription} className="p-6 flex flex-col gap-5">
              {/* Patient selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Patient <span className="text-danger-500">*</span>
                </label>
                <select
                  value={selectedPatientId}
                  onChange={e => {
                    setSelectedPatientId(e.target.value);
                    if (formErrors.patient) {
                      setFormErrors(prev => ({ ...prev, patient: '' }));
                    }
                  }}
                  className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.patient ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                  disabled={patientsLoading}
                >
                  <option value="">
                    {patientsLoading ? 'Loading patients...' : 'Select a patient'}
                  </option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.full_name ?? 'Unknown'}{p.mrn ? ` (MRN: ${p.mrn})` : ''}
                    </option>
                  ))}
                </select>
                {formErrors.patient && (
                  <p className="text-xs text-danger-500 mt-1">{formErrors.patient}</p>
                )}
              </div>

              {/* Diagnosis */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Diagnosis <span className="text-danger-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter diagnosis..."
                  value={diagnosis}
                  onChange={e => {
                    setDiagnosis(e.target.value);
                    if (formErrors.diagnosis) {
                      setFormErrors(prev => ({ ...prev, diagnosis: '' }));
                    }
                  }}
                  className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.diagnosis ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                />
                {formErrors.diagnosis && (
                  <p className="text-xs text-danger-500 mt-1">{formErrors.diagnosis}</p>
                )}
              </div>

              {/* Medications section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-slate-700">
                    Medications <span className="text-danger-500">*</span>
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={<Plus size={14} />}
                    onClick={handleAddMedicationRow}
                  >
                    Add Medication
                  </Button>
                </div>

                {formErrors.medications && (
                  <p className="text-xs text-danger-500 mb-2">{formErrors.medications}</p>
                )}

                <div className="flex flex-col gap-3">
                  {medicationRows.map((row, idx) => (
                    <div key={row.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Medication {idx + 1}
                        </span>
                        {medicationRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicationRow(row.id)}
                            className="p-1.5 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                            title="Remove medication"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Medicine Name <span className="text-danger-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={row.name}
                            onChange={e => handleMedicationChange(row.id, 'name', e.target.value)}
                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors[row.id] ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                              }`}
                            placeholder="e.g., Amoxicillin"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Dosage</label>
                          <input
                            type="text"
                            value={row.dosage}
                            onChange={e => handleMedicationChange(row.id, 'dosage', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                            placeholder="e.g., 500mg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Frequency</label>
                          <select
                            value={row.frequency}
                            onChange={e => handleMedicationChange(row.id, 'frequency', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                          >
                            {FREQUENCY_OPTIONS.map(f => (
                              <option key={f} value={f} className="capitalize">
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Duration</label>
                          <input
                            type="text"
                            value={row.duration}
                            onChange={e => handleMedicationChange(row.id, 'duration', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                            placeholder="e.g., 7 days"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Instructions</label>
                        <input
                          type="text"
                          value={row.instructions}
                          onChange={e => handleMedicationChange(row.id, 'instructions', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                          placeholder="e.g., Take after meals"
                        />
                      </div>

                      {formErrors[row.id] && (
                        <p className="text-xs text-danger-500 mt-2 flex items-center gap-1">
                          <AlertCircle size={12} />
                          {formErrors[row.id]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none"
                  placeholder="Additional notes for the pharmacist..."
                />
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={handleCloseCreate}
                  disabled={creating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  fullWidth
                  loading={creating}
                  icon={creating ? undefined : <Plus size={16} />}
                >
                  Create Prescription
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
