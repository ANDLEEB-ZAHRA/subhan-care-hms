// src/pages/dashboard/PrescriptionsPage.tsx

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
  Edit2,
  Activity,
  TrendingUp,
  CalendarDays,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import { createNotification } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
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
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // View/Edit modal state
  const [viewing, setViewing] = useState<Prescription | null>(null);
  const [editing, setEditing] = useState<Prescription | null>(null);
  const [dispensing, setDispensing] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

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
  const canEdit = isDoctor || isAdmin;

  // -------------------------------------------------------------------------
  // Data fetching with error handling
  // -------------------------------------------------------------------------

  const fetchPrescriptions = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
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

      if (prescriptionsError) {
        const handled = handleApiError(prescriptionsError, 'fetchPrescriptions');
        if (!handled) throw prescriptionsError;
      }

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

        if (patientsError) {
          const handled = handleApiError(patientsError, 'fetchPatients');
          if (!handled) throw patientsError;
        }

        if (patientsData) {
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

        if (doctorsError) {
          const handled = handleApiError(doctorsError, 'fetchDoctors');
          if (!handled) throw doctorsError;
        }

        if (doctorsData) {
          const profileIds = doctorsData.map(d => d.profile_id).filter(Boolean);

          let profilesMap = new Map();
          if (profileIds.length > 0) {
            const { data: profilesData, error: profilesError } = await supabase
              .from('profiles')
              .select('id, full_name')
              .in('id', profileIds);

            if (profilesError) {
              const handled = handleApiError(profilesError, 'fetchProfiles');
              if (!handled) throw profilesError;
            }

            if (profilesData) {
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
    } catch (err: any) {
      console.error('Error fetching prescriptions:', err);
      const handled = handleApiError(err, 'fetchPrescriptions');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load prescriptions');
        addToast('error', err instanceof Error ? err.message : 'Failed to load prescriptions');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  // Handle refresh
  const handleRefresh = () => {
    fetchPrescriptions(false);
  };

  const fetchPatients = useCallback(async () => {
    try {
      setPatientsLoading(true);
      const { data, error: fetchError } = await supabase
        .from('patients')
        .select('id, full_name, mrn')
        .eq('is_active', true)
        .order('full_name', { ascending: true });

      if (fetchError) {
        const handled = handleApiError(fetchError, 'fetchPatientsList');
        if (!handled) throw fetchError;
      }

      setPatients((data ?? []) as PatientOption[]);
    } catch (err: any) {
      const handled = handleApiError(err, 'fetchPatientsList');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to load patients');
      }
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
    setEditing(null);
  };

  // -------------------------------------------------------------------------
  // Edit handlers
  // -------------------------------------------------------------------------

  const handleOpenEdit = (rx: Prescription) => {
    setEditing(rx);
    setSelectedPatientId(rx.patient?.id || '');
    setDiagnosis(rx.diagnosis || '');

    const meds = rx.medications || [];
    if (meds.length === 0) {
      setMedicationRows([makeMedicationRow()]);
    } else {
      setMedicationRows(meds.map((m: any) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        name: m.name || '',
        dosage: m.dosage || '',
        frequency: m.frequency || 'once daily',
        duration: m.duration || '',
        instructions: m.instructions || '',
      })));
    }
    setNotes(rx.notes || '');
    setFormErrors({});
    setShowCreateModal(true);
    if (patients.length === 0) {
      fetchPatients();
    }
  };

  const handleUpdatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCreateForm()) return;
    if (!profile) {
      addToast('error', 'User profile not found');
      return;
    }
    if (!editing) return;

    try {
      setEditLoading(true);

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
        setEditLoading(false);
        return;
      }

      const updateData = {
        patient_id: selectedPatientId,
        diagnosis: diagnosis.trim(),
        medications: medicationsArray,
        notes: notes.trim() || null,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('prescriptions')
        .update(updateData)
        .eq('id', editing.id);

      if (updateError) {
        const handled = handleApiError(updateError, 'updatePrescription');
        if (!handled) {
          addToast('error', `Failed to update prescription: ${updateError.message}`);
        }
        setEditLoading(false);
        return;
      }

      addToast('success', 'Prescription updated successfully!');
      handleCloseCreate();
      setEditing(null);
      fetchPrescriptions(false);
    } catch (err: any) {
      console.error('Error updating prescription:', err);
      const handled = handleApiError(err, 'updatePrescription');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update prescription');
      }
    } finally {
      setEditLoading(false);
    }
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

      let doctorId = null;

      if (isAdmin) {
        const { data: doctorsData, error: doctorsError } = await supabase
          .from('doctors')
          .select('id')
          .limit(1);

        if (doctorsError) {
          const handled = handleApiError(doctorsError, 'fetchDoctorForAdmin');
          if (!handled) throw doctorsError;
        }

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
          const handled = handleApiError(doctorError, 'fetchDoctorProfile');
          if (!handled) {
            addToast('error', 'Failed to find doctor profile');
          }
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

      const { data, error: insertError } = await supabase
        .from('prescriptions')
        .insert([prescriptionData])
        .select();

      if (insertError) {
        const handled = handleApiError(insertError, 'createPrescription');
        if (!handled) {
          addToast('error', `Failed to create prescription: ${insertError.message}`);
        }
        setCreating(false);
        return;
      }

      addToast('success', 'Prescription created successfully!');
      handleCloseCreate();
      fetchPrescriptions(false);
    } catch (err: any) {
      console.error('Error creating prescription:', err);
      const handled = handleApiError(err, 'createPrescription');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to create prescription');
      }
    } finally {
      setCreating(false);
    }
  };

  // -------------------------------------------------------------------------
  // Dispense handler with error handling
  // -------------------------------------------------------------------------

  const handleDispense = async (rx: Prescription) => {
    if (!profile) {
      addToast('error', 'User profile not found');
      return;
    }

    try {
      setDispensing(true);

      const { error: dispenseError } = await supabase
        .from('prescriptions')
        .update({
          is_dispensed: true,
          dispensed_at: new Date().toISOString(),
          dispensed_by: profile.id,
        })
        .eq('id', rx.id);

      if (dispenseError) {
        const handled = handleApiError(dispenseError, 'dispensePrescription');
        if (!handled) throw dispenseError;
      }

      const patientName = rx.patient?.full_name ?? 'patient';
      try {
        await createNotification({
          title: 'Prescription Dispensed',
          message: `Prescription for ${patientName} has been dispensed`,
          type: 'system',
        });
      } catch (notifErr) {
        console.error('Failed to create notification:', notifErr);
      }

      addToast('success', 'Prescription dispensed successfully');
      setViewing(null);
      fetchPrescriptions(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'dispensePrescription');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to dispense prescription');
      }
    } finally {
      setDispensing(false);
    }
  };

  // -------------------------------------------------------------------------
  // Delete handler with error handling
  // -------------------------------------------------------------------------

  const handleDelete = async (rx: Prescription) => {
    if (!confirm('Are you sure you want to delete this prescription?')) return;

    try {
      const { error: deleteError } = await supabase
        .from('prescriptions')
        .delete()
        .eq('id', rx.id);

      if (deleteError) {
        const handled = handleApiError(deleteError, 'deletePrescription');
        if (!handled) throw deleteError;
      }

      addToast('success', 'Prescription deleted successfully');
      setViewing(null);
      fetchPrescriptions(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'deletePrescription');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to delete prescription');
      }
    }
  };

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const renderStatusBadge = (status: PrescriptionStatus) => {
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
          <Clock size={12} />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 border border-green-200">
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

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading prescriptions...</p>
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
            <Pill size={28} className="text-primary-600" />
            Prescriptions
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage and track patient prescriptions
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
          {canCreate && (
            <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
              New Prescription
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards - Professional Color Coding */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Prescriptions - Primary */}
        <Card className="bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
              <FileText size={24} className="text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{summary.total}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total Prescriptions</p>
            </div>
          </div>
        </Card>

        {/* Pending - Amber/Warning */}
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Clock size={24} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{summary.pending}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Pending</p>
            </div>
          </div>
        </Card>

        {/* Dispensed - Green/Success */}
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
              <CheckCircle size={24} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{summary.dispensed}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Dispensed</p>
            </div>
          </div>
        </Card>

        {/* Today's - Secondary/Blue */}
        <Card className="bg-gradient-to-br from-secondary-50 to-secondary-100 border-secondary-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-secondary-500/20 flex items-center justify-center">
              <CalendarDays size={24} className="text-secondary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{summary.today}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Today's</p>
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
      </Card>

      {/* Prescriptions Table */}
      <Card padding="none" className="overflow-hidden">
        {filteredPrescriptions.length === 0 ? (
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
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-slate-100 border-b-2 border-slate-200">
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">ID</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Patient</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Doctor</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Diagnosis</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Medications</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Created</th>
                  <th className="text-center text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPrescriptions.map((rx, index) => {
                  const medCount = Array.isArray(rx.medications) ? rx.medications.length : 0;
                  return (
                    <tr key={rx.id} className={`hover:bg-slate-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                          #{rx.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary-100 text-primary-700 text-xs font-bold">
                            {rx.patient?.full_name?.[0]?.toUpperCase() || 'U'}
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
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-secondary-100 text-secondary-700 text-xs font-bold">
                            {rx.doctor?.profile?.full_name?.[0]?.toUpperCase() || 'D'}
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
                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600 max-w-[150px] truncate block">
                          {rx.diagnosis || 'No diagnosis'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {renderMedicationCount(medCount)}
                      </td>
                      <td className="px-4 py-3.5">
                        {renderStatusBadge(dbStatusToUi(rx.is_dispensed))}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600">
                          {formatDate(rx.created_at)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewing(rx)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View details"
                          >
                            <Eye size={15} />
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => handleOpenEdit(rx)}
                              className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={15} />
                            </button>
                          )}
                          {canDispense && dbStatusToUi(rx.is_dispensed) === 'pending' && (
                            <button
                              onClick={() => handleDispense(rx)}
                              className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Dispense"
                            >
                              <CheckCircle size={15} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(rx)}
                              className="p-1.5 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={15} />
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

      {/* View Details Modal */}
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
                <div className="p-3 bg-gradient-to-br from-primary-50 to-primary-100/50 rounded-lg border border-primary-200/50">
                  <p className="text-xs font-medium text-primary-600 uppercase tracking-wider mb-1">Patient</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {viewing.patient?.full_name ?? 'Unknown'}
                  </p>
                  {viewing.patient?.mrn && (
                    <p className="text-xs text-slate-500">MRN: {viewing.patient.mrn}</p>
                  )}
                </div>
                <div className="p-3 bg-gradient-to-br from-secondary-50 to-secondary-100/50 rounded-lg border border-secondary-200/50">
                  <p className="text-xs font-medium text-secondary-600 uppercase tracking-wider mb-1">Doctor</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {viewing.doctor?.profile?.full_name ?? 'Unknown'}
                  </p>
                  {viewing.doctor?.specialization && (
                    <p className="text-xs text-slate-500">{viewing.doctor.specialization}</p>
                  )}
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Created</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {formatDateTime(viewing.created_at)}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Status</p>
                  <div className="mt-1">{renderStatusBadge(dbStatusToUi(viewing.is_dispensed))}</div>
                </div>
                <div className="sm:col-span-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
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
                      <div key={idx} className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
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
                {canEdit && (
                  <Button
                    type="button"
                    fullWidth
                    variant="outline"
                    icon={<Edit2 size={16} />}
                    onClick={() => {
                      const rx = viewing;
                      setViewing(null);
                      handleOpenEdit(rx);
                    }}
                  >
                    Edit
                  </Button>
                )}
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

      {/* Create/Edit Prescription Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseCreate} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                {editing ? (
                  <>
                    <Edit2 size={20} className="text-primary-600" />
                    Edit Prescription
                  </>
                ) : (
                  <>
                    <Plus size={20} className="text-primary-600" />
                    New Prescription
                  </>
                )}
              </h2>
              <button
                onClick={handleCloseCreate}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={editing ? handleUpdatePrescription : handleCreatePrescription} className="p-6 flex flex-col gap-5">
              {/* Form Header */}
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <Pill size={20} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    {editing ? 'Edit Prescription Information' : 'Create New Prescription'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editing ? 'Update the prescription details below' : 'Fill in the details to create a new prescription'}
                  </p>
                </div>
              </div>

              {/* Patient selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Patient <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={selectedPatientId}
                    onChange={e => {
                      setSelectedPatientId(e.target.value);
                      if (formErrors.patient) {
                        setFormErrors(prev => ({ ...prev, patient: '' }));
                      }
                    }}
                    className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.patient ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                      }`}
                    disabled={patientsLoading || !!editing}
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
                </div>
                {formErrors.patient && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.patient}</p>
                )}
              </div>

              {/* Diagnosis */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Diagnosis <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Stethoscope size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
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
                    className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.diagnosis ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                      }`}
                  />
                </div>
                {formErrors.diagnosis && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.diagnosis}</p>
                )}
              </div>

              {/* Medications section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Pill size={16} className="text-primary-500" />
                    Medications <span className="text-red-500">*</span>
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
                  <p className="text-xs text-red-500 mb-2">{formErrors.medications}</p>
                )}

                <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
                  {medicationRows.map((row, idx) => (
                    <div key={row.id} className="p-4 border border-slate-200 rounded-lg bg-gradient-to-br from-slate-50 to-slate-100/50 hover:border-primary-200 transition-colors">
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
                            Medicine Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={row.name}
                            onChange={e => handleMedicationChange(row.id, 'name', e.target.value)}
                            className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors[row.id] ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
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
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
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
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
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
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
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
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                          placeholder="e.g., Take after meals"
                        />
                      </div>

                      {formErrors[row.id] && (
                        <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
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
                <div className="relative">
                  <ClipboardList size={18} className="absolute left-3 top-3 text-slate-400" />
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={3}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none transition-all"
                    placeholder="Additional notes for the pharmacist..."
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={handleCloseCreate}
                  disabled={creating || editLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  fullWidth
                  loading={creating || editLoading}
                  className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all duration-200"
                >
                  {editing ? (
                    <span className="flex items-center gap-2">
                      <Edit2 size={18} />
                      Update Prescription
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Plus size={18} />
                      Create Prescription
                    </span>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}