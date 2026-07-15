import { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  AlertCircle,
  Loader2,
  Filter,
  RefreshCw,
  UserX,
  UserCheck,
  Calendar,
  FileText,
  CreditCard,
  Stethoscope,
  Pill,
  DollarSign,
  MapPin,
  Heart,
  User,
  Activity,
  UserPlus,
  MapPinned,
  PhoneCall,
  Building2,
  ClipboardList,
  History,
  Save,
  Trash2,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getPatients,
  createPatient,
  updatePatient,
  softDeletePatient,
  restorePatient,
} from '../../services/hospitalService';
import { supabase } from '../../services/supabase';
import type { Patient, PatientFormData, Gender, BloodGroup } from '../../types';
import { getErrorMessage } from '../../utils';

const GENDER_OPTIONS: Gender[] = ['male', 'female', 'other'];
const BLOOD_GROUP_OPTIONS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ITEMS_PER_PAGE = 10;

// Types for patient data
interface Allergy {
  name: string;
  severity: 'mild' | 'moderate' | 'severe';
}

interface ConsultationRecord {
  id: string;
  type: 'appointment' | 'prescription';
  date: string;
  doctor_name: string;
  diagnosis: string;
  notes: string;
  status: string;
  medications?: string[];
}

interface AppointmentRecord {
  id: string;
  date: string;
  time: string;
  doctor_name: string;
  type: string;
  status: string;
  notes: string;
}

interface PrescriptionRecord {
  id: string;
  date: string;
  doctor_name: string;
  diagnosis: string;
  medications: string[];
  status: string;
  notes: string;
}

interface InvoiceRecord {
  id: string;
  invoice_number: string;
  date: string;
  amount: number;
  status: string;
}

// Extended patient type with additional details
interface PatientWithDetails {
  id: string;
  mrn: string;
  full_name: string;
  cnic: string | null;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  gender: Gender | null;
  blood_group: BloodGroup | null;
  address: string | null;
  emergency_contact: string | null;
  allergies: Allergy[];
  medical_history: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  consultations: ConsultationRecord[];
  appointments: AppointmentRecord[];
  prescriptions: PrescriptionRecord[];
  invoices: InvoiceRecord[];
}

// Helper to convert Patient to PatientWithDetails
const convertPatientToDetails = (patient: Patient): PatientWithDetails => {
  let allergies: Allergy[] = [];
  if (patient.allergies) {
    if (Array.isArray(patient.allergies)) {
      allergies = patient.allergies.map((a: any) =>
        typeof a === 'string' ? { name: a, severity: 'moderate' as const } : a as Allergy
      );
    }
  }

  return {
    id: patient.id,
    mrn: patient.mrn,
    full_name: patient.full_name,
    cnic: patient.cnic || null,
    phone: patient.phone || null,
    email: patient.email || null,
    date_of_birth: patient.date_of_birth || null,
    gender: patient.gender || null,
    blood_group: patient.blood_group || null,
    address: patient.address || null,
    emergency_contact: patient.emergency_contact || null,
    allergies: allergies,
    medical_history: patient.medical_history || null,
    is_active: patient.is_active,
    created_at: patient.created_at,
    updated_at: patient.updated_at,
    created_by: patient.created_by || null,
    consultations: [],
    appointments: [],
    prescriptions: [],
    invoices: [],
  };
};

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
  const [selectedPatient, setSelectedPatient] = useState<PatientWithDetails | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'history' | 'appointments' | 'prescriptions' | 'invoices'>('info');

  // Allergy modal states
  const [showAllergyModal, setShowAllergyModal] = useState(false);
  const [newAllergy, setNewAllergy] = useState('');
  const [allergySeverity, setAllergySeverity] = useState<'mild' | 'moderate' | 'severe'>('moderate');
  const [editingAllergyIndex, setEditingAllergyIndex] = useState<number | null>(null);

  // Medical History Entry states
  const [showMedicalHistoryModal, setShowMedicalHistoryModal] = useState(false);
  const [medicalHistoryEntries, setMedicalHistoryEntries] = useState<{
    condition: string;
    diagnosed_date: string;
    status: 'active' | 'resolved' | 'managed';
    notes: string;
  }[]>([]);
  const [newMedicalEntry, setNewMedicalEntry] = useState({
    condition: '',
    diagnosed_date: '',
    status: 'active' as 'active' | 'resolved' | 'managed',
    notes: '',
  });
  const [editingEntryIndex, setEditingEntryIndex] = useState<number | null>(null);

  // Form state - matches PatientFormData from index.ts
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

  // Statistics
  const totalPatients = patients.length;
  const activePatients = patients.filter(p => p.is_active).length;
  const inactivePatients = patients.filter(p => !p.is_active).length;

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

  // ========== FETCH PATIENT DETAILS WITH APPOINTMENTS, PRESCRIPTIONS, INVOICES ==========
  const fetchPatientDetails = async (patientId: string) => {
    try {
      console.log('=== FETCHING PATIENT DETAILS FOR ID:', patientId);

      // Fetch patient from Supabase
      const { data: patientData, error: patientError } = await supabase
        .from('patients')
        .select('*')
        .eq('id', patientId)
        .single();

      if (patientError) {
        console.error('Error fetching patient:', patientError);
        addToast('error', 'Patient not found');
        return;
      }

      if (!patientData) {
        addToast('error', 'Patient not found');
        return;
      }

      console.log('Patient data from Supabase:', patientData);

      // ========== FETCH PRESCRIPTIONS ==========
      const { data: prescriptionsData, error: prescriptionsError } = await supabase
        .from('prescriptions')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      if (prescriptionsError) {
        console.error('Error fetching prescriptions:', prescriptionsError);
      }

      console.log('PRESCRIPTIONS count:', prescriptionsData?.length || 0);

      // ========== FETCH APPOINTMENTS ==========
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', patientId)
        .order('start_time', { ascending: false });

      if (appointmentsError) {
        console.error('Error fetching appointments:', appointmentsError);
      }

      console.log('RAW APPOINTMENTS Data:', appointmentsData);
      console.log('APPOINTMENTS count:', appointmentsData?.length || 0);

      // ========== FETCH INVOICES ==========
      const { data: invoicesData, error: invoicesError } = await supabase
        .from('invoices')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      if (invoicesError) {
        console.error('Error fetching invoices:', invoicesError);
      }
      console.log('Invoices count:', invoicesData?.length || 0);

      // ========== FETCH DOCTOR NAMES ==========
      let doctorNamesMap = new Map();

      // Get all doctor IDs from appointments and prescriptions
      const appointmentDoctorIds = (appointmentsData || []).map((a: any) => a.doctor_id).filter(Boolean);
      const prescriptionDoctorIds = (prescriptionsData || []).map((p: any) => p.doctor_id).filter(Boolean);
      const allDoctorIds = [...new Set([...appointmentDoctorIds, ...prescriptionDoctorIds])];

      if (allDoctorIds.length > 0) {
        const { data: doctorsData, error: doctorsError } = await supabase
          .from('doctors')
          .select('id, profile_id, specialization')
          .in('id', allDoctorIds);

        if (!doctorsError && doctorsData) {
          const profileIds = doctorsData.map((d: any) => d.profile_id).filter(Boolean);
          if (profileIds.length > 0) {
            const { data: profilesData, error: profilesError } = await supabase
              .from('profiles')
              .select('id, full_name')
              .in('id', profileIds);

            if (!profilesError && profilesData) {
              profilesData.forEach((p: any) => {
                const doctor = doctorsData.find((d: any) => d.profile_id === p.id);
                if (doctor) {
                  doctorNamesMap.set(doctor.id, p.full_name || 'Unknown');
                }
              });
            }
          }
          doctorsData.forEach((d: any) => {
            if (!doctorNamesMap.has(d.id)) {
              doctorNamesMap.set(d.id, 'Unknown');
            }
          });
        }
      }

      console.log('Doctor Names Map:', doctorNamesMap);

      // ========== TRANSFORM APPOINTMENTS ==========
      const appointments: AppointmentRecord[] = (appointmentsData || []).map((a: any) => {
        let formattedDate = '';
        let formattedTime = '';

        if (a.start_time) {
          try {
            const dateObj = new Date(a.start_time);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toLocaleDateString('en-PK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
              formattedTime = dateObj.toLocaleTimeString('en-PK', {
                hour: '2-digit',
                minute: '2-digit',
              });
            } else {
              formattedDate = a.start_time.split('T')[0] || a.start_time;
              formattedTime = a.start_time.split('T')[1]?.slice(0, 5) || '';
            }
          } catch (e) {
            formattedDate = a.start_time || 'No Date';
          }
        }

        const doctorName = a.doctor_id && doctorNamesMap.has(a.doctor_id)
          ? doctorNamesMap.get(a.doctor_id)
          : 'Unknown';

        return {
          id: a.id,
          date: formattedDate,
          time: formattedTime,
          doctor_name: doctorName,
          type: a.type || 'Consultation',
          status: a.status || 'scheduled',
          notes: a.notes || '',
        };
      });

      console.log('TRANSFORMED APPOINTMENTS:', appointments);

      // ========== TRANSFORM PRESCRIPTIONS ==========
      const prescriptions: PrescriptionRecord[] = (prescriptionsData || []).map((p: any) => {
        let medications: string[] = [];
        if (p.medications) {
          if (Array.isArray(p.medications)) {
            medications = p.medications.map((m: any) => {
              if (typeof m === 'string') return m;
              return m.name || m.medication_name || 'Unnamed';
            });
          }
        }
        const doctorName = p.doctor_id && doctorNamesMap.has(p.doctor_id)
          ? doctorNamesMap.get(p.doctor_id)
          : 'Unknown';

        let formattedDate = '';
        if (p.created_at) {
          try {
            const dateObj = new Date(p.created_at);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toLocaleDateString('en-PK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
            } else {
              formattedDate = p.created_at.split('T')[0] || p.created_at;
            }
          } catch (e) {
            formattedDate = p.created_at || 'No Date';
          }
        }

        return {
          id: p.id,
          date: formattedDate,
          doctor_name: doctorName,
          diagnosis: p.diagnosis || 'N/A',
          medications: medications,
          status: p.is_dispensed ? 'dispensed' : 'pending',
          notes: p.notes || '',
        };
      });

      console.log('TRANSFORMED PRESCRIPTIONS:', prescriptions);

      // ========== TRANSFORM INVOICES ==========
      const invoices: InvoiceRecord[] = (invoicesData || []).map((i: any) => {
        let formattedDate = '';
        if (i.created_at) {
          try {
            const dateObj = new Date(i.created_at);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toLocaleDateString('en-PK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
            } else {
              formattedDate = i.created_at.split('T')[0] || i.created_at;
            }
          } catch (e) {
            formattedDate = i.created_at || 'No Date';
          }
        }
        return {
          id: i.id,
          invoice_number: i.invoice_number || i.id.slice(0, 8),
          date: formattedDate,
          amount: i.grand_total || i.total_amount || 0,
          status: i.status || i.payment_status || 'pending',
        };
      });

      // ========== CREATE CONSULTATIONS ==========
      const consultations: ConsultationRecord[] = [
        ...(appointmentsData || []).map((a: any) => {
          const doctorName = a.doctor_id && doctorNamesMap.has(a.doctor_id)
            ? doctorNamesMap.get(a.doctor_id)
            : 'Unknown';
          let formattedDate = '';
          if (a.start_time) {
            try {
              const dateObj = new Date(a.start_time);
              if (!isNaN(dateObj.getTime())) {
                formattedDate = dateObj.toLocaleDateString('en-PK', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
              } else {
                formattedDate = a.start_time.split('T')[0] || a.start_time;
              }
            } catch (e) {
              formattedDate = a.start_time || 'No Date';
            }
          }
          return {
            id: a.id,
            type: 'appointment' as const,
            date: formattedDate,
            doctor_name: doctorName,
            diagnosis: a.type || 'Consultation',
            notes: a.notes || '',
            status: a.status || 'scheduled',
          };
        }),
        ...(prescriptionsData || []).map((p: any) => {
          const doctorName = p.doctor_id && doctorNamesMap.has(p.doctor_id)
            ? doctorNamesMap.get(p.doctor_id)
            : 'Unknown';
          let formattedDate = '';
          if (p.created_at) {
            try {
              const dateObj = new Date(p.created_at);
              if (!isNaN(dateObj.getTime())) {
                formattedDate = dateObj.toLocaleDateString('en-PK', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
              } else {
                formattedDate = p.created_at.split('T')[0] || p.created_at;
              }
            } catch (e) {
              formattedDate = p.created_at || 'No Date';
            }
          }
          return {
            id: p.id,
            type: 'prescription' as const,
            date: formattedDate,
            doctor_name: doctorName,
            diagnosis: p.diagnosis || 'Prescription',
            notes: p.notes || '',
            status: p.is_dispensed ? 'dispensed' : 'pending',
            medications: Array.isArray(p.medications) ? p.medications.map((m: any) => typeof m === 'string' ? m : m.name || m.medication_name || 'Unnamed') : [],
          };
        }),
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Convert to PatientWithDetails
      const patient = patientData as Patient;
      const patientWithDetails = convertPatientToDetails(patient);
      patientWithDetails.appointments = appointments;
      patientWithDetails.prescriptions = prescriptions;
      patientWithDetails.invoices = invoices;
      patientWithDetails.consultations = consultations;

      setSelectedPatient(patientWithDetails);

    } catch (err) {
      console.error('Error fetching patient details:', err);
      addToast('error', 'Failed to load patient details');
    }
  };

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
    setMedicalHistoryEntries([]);
  };

  const handleOpenCreate = () => {
    resetForm();
    setModalMode('create');
    setSelectedPatient(null);
    setActiveTab('info');
    setShowModal(true);
  };

  const handleOpenEdit = (patient: Patient) => {
    let allergiesString = '';
    if (Array.isArray(patient.allergies)) {
      allergiesString = patient.allergies
        .map(a => typeof a === 'string' ? a : (a as Allergy).name)
        .join(', ');
    }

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
      allergies: allergiesString,
      medical_history: patient.medical_history || '',
    });

    // Parse medical history entries if they exist
    if (patient.medical_history) {
      try {
        const parsed = JSON.parse(patient.medical_history);
        if (Array.isArray(parsed)) {
          setMedicalHistoryEntries(parsed);
        } else {
          setMedicalHistoryEntries([]);
        }
      } catch {
        setMedicalHistoryEntries([]);
      }
    } else {
      setMedicalHistoryEntries([]);
    }

    const patientWithDetails = convertPatientToDetails(patient);
    setSelectedPatient(patientWithDetails);
    setModalMode('edit');
    setActiveTab('info');
    setShowModal(true);
  };

  const handleOpenView = async (patient: Patient) => {
    console.log('Opening view for patient:', patient.id, patient.full_name);
    setModalMode('view');
    setActiveTab('info');
    setShowModal(true);
    await fetchPatientDetails(patient.id);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedPatient(null);
    resetForm();
    setActiveTab('info');
    setShowAllergyModal(false);
    setShowMedicalHistoryModal(false);
    setMedicalHistoryEntries([]);
  };

  // Allergy handlers
  const handleAddAllergy = () => {
    if (!newAllergy.trim()) {
      addToast('error', 'Please enter an allergy');
      return;
    }

    if (!selectedPatient) return;

    const currentAllergies = selectedPatient.allergies || [];
    const newAllergyObj: Allergy = {
      name: newAllergy.trim(),
      severity: allergySeverity
    };

    let updatedAllergies: Allergy[];
    if (editingAllergyIndex !== null) {
      updatedAllergies = currentAllergies.map((a, i) =>
        i === editingAllergyIndex ? newAllergyObj : a
      );
    } else {
      updatedAllergies = [...currentAllergies, newAllergyObj];
    }

    const updatedPatient = {
      ...selectedPatient,
      allergies: updatedAllergies,
    };
    setSelectedPatient(updatedPatient);

    saveAllergiesToDatabase(selectedPatient.id, updatedAllergies);

    setNewAllergy('');
    setAllergySeverity('moderate');
    setEditingAllergyIndex(null);
    setShowAllergyModal(false);
    addToast('success', `Allergy ${editingAllergyIndex !== null ? 'updated' : 'added'} successfully`);
  };

  const saveAllergiesToDatabase = async (patientId: string, allergies: Allergy[]) => {
    try {
      const allergyStrings = allergies.map(a => a.name);
      const { error } = await supabase
        .from('patients')
        .update({ allergies: allergyStrings })
        .eq('id', patientId);

      if (error) throw error;
    } catch (err) {
      console.error('Error saving allergies:', err);
      addToast('error', 'Failed to save allergies to database');
    }
  };

  const handleDeleteAllergy = (index: number) => {
    if (!selectedPatient) return;
    if (!confirm('Are you sure you want to remove this allergy?')) return;

    const allergies = selectedPatient.allergies || [];
    const updatedAllergies = allergies.filter((_, i) => i !== index);

    const updatedPatient = {
      ...selectedPatient,
      allergies: updatedAllergies,
    };
    setSelectedPatient(updatedPatient);

    saveAllergiesToDatabase(selectedPatient.id, updatedAllergies);
    addToast('success', 'Allergy removed successfully');
  };

  const handleEditAllergy = (index: number) => {
    if (!selectedPatient || !selectedPatient.allergies) return;
    const allergy = selectedPatient.allergies[index];
    setNewAllergy(allergy.name || '');
    setAllergySeverity(allergy.severity || 'moderate');
    setEditingAllergyIndex(index);
    setShowAllergyModal(true);
  };

  // ========== MEDICAL HISTORY HANDLERS ==========
  const handleAddMedicalEntry = () => {
    if (!newMedicalEntry.condition.trim()) {
      addToast('error', 'Please enter a condition');
      return;
    }

    let updatedEntries;
    if (editingEntryIndex !== null) {
      updatedEntries = medicalHistoryEntries.map((entry, i) =>
        i === editingEntryIndex ? { ...newMedicalEntry } : entry
      );
      setMedicalHistoryEntries(updatedEntries);
      addToast('success', 'Medical history entry updated successfully');
    } else {
      updatedEntries = [...medicalHistoryEntries, { ...newMedicalEntry }];
      setMedicalHistoryEntries(updatedEntries);
      addToast('success', 'Medical history entry added successfully');
    }

    // Update form data medical history
    const historyJSON = JSON.stringify(updatedEntries);
    setFormData(prev => ({ ...prev, medical_history: historyJSON }));

    setNewMedicalEntry({
      condition: '',
      diagnosed_date: '',
      status: 'active',
      notes: '',
    });
    setEditingEntryIndex(null);
    setShowMedicalHistoryModal(false);
  };

  const handleEditMedicalEntry = (index: number) => {
    const entry = medicalHistoryEntries[index];
    setNewMedicalEntry({
      condition: entry.condition,
      diagnosed_date: entry.diagnosed_date || '',
      status: entry.status,
      notes: entry.notes || '',
    });
    setEditingEntryIndex(index);
    setShowMedicalHistoryModal(true);
  };

  const handleDeleteMedicalEntry = (index: number) => {
    if (!confirm('Are you sure you want to remove this medical history entry?')) return;
    const updatedEntries = medicalHistoryEntries.filter((_, i) => i !== index);
    setMedicalHistoryEntries(updatedEntries);
    const historyJSON = JSON.stringify(updatedEntries);
    setFormData(prev => ({ ...prev, medical_history: historyJSON }));
    addToast('success', 'Medical history entry removed');
  };

  const handleOpenMedicalHistoryModal = () => {
    setNewMedicalEntry({
      condition: '',
      diagnosed_date: '',
      status: 'active',
      notes: '',
    });
    setEditingEntryIndex(null);
    setShowMedicalHistoryModal(true);
  };

  // CNIC validation
  const validateCNIC = (cnic: string): boolean => {
    if (!cnic) return true;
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

      let allergiesArray: string[] = [];
      if (formData.allergies) {
        if (typeof formData.allergies === 'string') {
          allergiesArray = formData.allergies.split(',').map(s => s.trim()).filter(Boolean);
        }
      }

      // Convert medical history entries to JSON string
      let medicalHistoryValue = formData.medical_history;
      if (medicalHistoryEntries.length > 0 && !medicalHistoryValue) {
        medicalHistoryValue = JSON.stringify(medicalHistoryEntries);
      }

      const patientData: PatientFormData = {
        full_name: formData.full_name,
        cnic: formData.cnic,
        phone: formData.phone,
        email: formData.email,
        date_of_birth: formData.date_of_birth,
        gender: formData.gender,
        blood_group: formData.blood_group as BloodGroup | '',
        address: formData.address,
        emergency_contact: formData.emergency_contact,
        allergies: allergiesArray.join(','),
        medical_history: medicalHistoryValue || '',
      };

      console.log('Saving patient data:', patientData);

      if (modalMode === 'create') {
        const newPatient = await createPatient(patientData);
        addToast('success', `Patient registered successfully. MRN: ${newPatient.mrn}`);
        handleCloseModal();
        fetchPatients();
      } else if (modalMode === 'edit' && selectedPatient) {
        await updatePatient(selectedPatient.id, patientData);
        addToast('success', 'Patient updated successfully');
        handleCloseModal();
        fetchPatients();
      }

    } catch (err) {
      console.error('Save error:', err);
      addToast('error', getErrorMessage(err, 'Failed to save patient'));
    } finally {
      setFormLoading(false);
    }
  };

  // Soft delete
  const handleSoftDelete = async (patient: Patient | PatientWithDetails) => {
    if (!confirm(`Deactivate patient ${patient.full_name}? This can be undone later.`)) return;

    try {
      await softDeletePatient(patient.id);
      addToast('success', 'Patient deactivated successfully');
      handleCloseModal();
      fetchPatients();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to deactivate patient');
    }
  };

  // Restore
  const handleRestore = async (patient: Patient | PatientWithDetails) => {
    try {
      await restorePatient(patient.id);
      addToast('success', 'Patient restored successfully');
      handleCloseModal();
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
    if (!dateStr) return 'No Date';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'No Date';
      return date.toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch (e) {
      return 'No Date';
    }
  };

  // Format date time for display
  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return 'No Date';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'No Date';
      return date.toLocaleString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return 'No Date';
    }
  };

  // Calculate age from DOB
  const calculateAge = (dob: string | null) => {
    if (!dob) return '-';
    try {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return '-';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return `${age} yrs`;
    } catch (e) {
      return '-';
    }
  };

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'severe':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'mild':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  // Get severity icon
  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'severe':
        return <AlertCircle size={14} className="text-red-600" />;
      case 'moderate':
        return <AlertCircle size={14} className="text-yellow-600" />;
      case 'mild':
        return <AlertCircle size={14} className="text-blue-600" />;
      default:
        return <AlertCircle size={14} className="text-slate-600" />;
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      scheduled: 'bg-blue-100 text-blue-700',
      confirmed: 'bg-green-100 text-green-700',
      completed: 'bg-slate-100 text-slate-700',
      cancelled: 'bg-red-100 text-red-700',
      pending: 'bg-yellow-100 text-yellow-700',
      dispensed: 'bg-green-100 text-green-700',
      paid: 'bg-green-100 text-green-700',
      unpaid: 'bg-yellow-100 text-yellow-700',
      partial: 'bg-blue-100 text-blue-700',
      active: 'bg-blue-100 text-blue-700',
      resolved: 'bg-green-100 text-green-700',
      managed: 'bg-purple-100 text-purple-700',
    };
    return variants[status] || 'bg-slate-100 text-slate-700';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      scheduled: 'Scheduled',
      confirmed: 'Confirmed',
      completed: 'Completed',
      cancelled: 'Cancelled',
      pending: 'Pending',
      dispensed: 'Dispensed',
      paid: 'Paid',
      unpaid: 'Unpaid',
      partial: 'Partial',
      active: 'Active',
      resolved: 'Resolved',
      managed: 'Managed',
    };
    return labels[status] || status;
  };

  // Get status color for medical history
  const getMedicalStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'resolved':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'managed':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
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

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
              <Users size={24} className="text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{totalPatients}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total Patients</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
              <UserCheck size={24} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{activePatients}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Active Patients</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
              <UserX size={24} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{inactivePatients}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Inactive Patients</p>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Activity size={24} className="text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{totalPatients > 0 ? Math.round((activePatients / totalPatients) * 100) : 0}%</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Active Ratio</p>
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
      <Card padding="none" className="overflow-hidden shadow-sm">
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
              <table className="w-full min-w-[1000px]">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-50 to-slate-100 border-b-2 border-slate-200">
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Patient</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">MRN</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">CNIC</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Contact</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">DOB</th>
                    <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Age/Gender</th>
                    <th className="text-center text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Status</th>
                    <th className="text-center text-xs font-semibold text-slate-600 uppercase tracking-wider px-4 py-3.5 whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((patient, index) => (
                    <tr
                      key={patient.id}
                      className={`hover:bg-slate-50 transition-colors group ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${patient.is_active
                            ? 'bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-sm'
                            : 'bg-slate-200 text-slate-500'
                            }`}>
                            {patient.full_name[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{patient.full_name}</p>
                            {patient.blood_group && (
                              <p className="text-xs text-slate-400">Blood: {patient.blood_group}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="text-sm font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md whitespace-nowrap">
                          {patient.mrn}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600 font-mono whitespace-nowrap">
                          {patient.cnic || '—'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-0.5 min-w-[120px]">
                          {patient.phone && (
                            <p className="text-sm text-slate-600 flex items-center gap-1.5">
                              <Phone size={13} className="text-slate-400 flex-shrink-0" />
                              <span className="truncate">{patient.phone}</span>
                            </p>
                          )}
                          {patient.email && (
                            <p className="text-xs text-slate-400 flex items-center gap-1.5">
                              <Mail size={11} className="text-slate-400 flex-shrink-0" />
                              <span className="truncate">{patient.email}</span>
                            </p>
                          )}
                          {!patient.phone && !patient.email && (
                            <span className="text-sm text-slate-400">—</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600 whitespace-nowrap">
                          {formatDate(patient.date_of_birth)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-700">
                            {calculateAge(patient.date_of_birth)}
                          </span>
                          {patient.gender && (
                            <span className="text-xs text-slate-400">
                              {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${patient.is_active
                          ? 'bg-green-100 text-green-700 border border-green-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${patient.is_active ? 'bg-green-500' : 'bg-slate-400'}`}></span>
                          {patient.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenView(patient)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200 group-hover:scale-105"
                            title="View"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(patient)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200 group-hover:scale-105"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          {patient.is_active ? (
                            <button
                              onClick={() => handleSoftDelete(patient)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 group-hover:scale-105"
                              title="Deactivate"
                            >
                              <UserX size={16} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRestore(patient)}
                              className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200 group-hover:scale-105"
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
            <div className="px-4 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/50 flex-wrap gap-2">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium">{((currentPage - 1) * ITEMS_PER_PAGE) + 1}</span> to{' '}
                <span className="font-medium">{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</span> of{' '}
                <span className="font-medium">{totalCount}</span> patients
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                      className={`w-8 h-8 text-sm rounded-lg transition-all duration-200 ${currentPage === pageNum
                        ? 'bg-primary-600 text-white shadow-md'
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
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Patient Detail Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[95vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800">
                {modalMode === 'create' && (
                  <span className="flex items-center gap-2">
                    <UserPlus size={20} className="text-primary-600" />
                    Register New Patient
                  </span>
                )}
                {modalMode === 'edit' && (
                  <span className="flex items-center gap-2">
                    <Edit2 size={20} className="text-primary-600" />
                    Edit Patient
                  </span>
                )}
                {modalMode === 'view' && selectedPatient && (
                  <div className="flex items-center gap-3">
                    <span>Patient Details</span>
                    <span className="text-sm font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {selectedPatient.mrn}
                    </span>
                  </div>
                )}
              </h2>
              <button onClick={handleCloseModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              {modalMode === 'view' && selectedPatient ? (
                <div className="flex flex-col gap-6">
                  {/* Patient Header */}
                  <div className="flex items-start gap-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center shrink-0 shadow-lg">
                      <span className="text-white text-3xl font-bold">
                        {selectedPatient.full_name[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-slate-800">{selectedPatient.full_name}</h3>
                      <p className="text-slate-500 text-sm">MRN: {selectedPatient.mrn}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${selectedPatient.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                          {selectedPatient.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {selectedPatient.blood_group && (
                          <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-primary-100 text-primary-700">
                            Blood: {selectedPatient.blood_group}
                          </span>
                        )}
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-600">
                          {calculateAge(selectedPatient.date_of_birth)} • {selectedPatient.gender || 'N/A'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button variant="outline" size="sm" icon={<Edit2 size={14} />} onClick={() => {
                        const patientForEdit = {
                          id: selectedPatient.id,
                          mrn: selectedPatient.mrn,
                          full_name: selectedPatient.full_name,
                          cnic: selectedPatient.cnic,
                          phone: selectedPatient.phone,
                          email: selectedPatient.email,
                          date_of_birth: selectedPatient.date_of_birth,
                          gender: selectedPatient.gender,
                          blood_group: selectedPatient.blood_group,
                          address: selectedPatient.address,
                          emergency_contact: selectedPatient.emergency_contact,
                          allergies: selectedPatient.allergies.map(a => a.name),
                          medical_history: selectedPatient.medical_history,
                          is_active: selectedPatient.is_active,
                          created_at: selectedPatient.created_at,
                          updated_at: selectedPatient.updated_at,
                          created_by: selectedPatient.created_by,
                        };
                        handleOpenEdit(patientForEdit);
                      }}>
                        Edit
                      </Button>
                      <Button size="sm" icon={<Calendar size={14} />} onClick={() => {
                        window.location.href = `/dashboard/appointments?patient=${selectedPatient.id}`;
                      }}>
                        Book Appointment
                      </Button>
                    </div>
                  </div>

                  {/* Demographics Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><User size={14} className="text-primary-500" /> Full Name</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.full_name}</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><Calendar size={14} className="text-primary-500" /> Date of Birth</p>
                      <p className="text-sm font-medium text-slate-800">{formatDate(selectedPatient.date_of_birth)} ({calculateAge(selectedPatient.date_of_birth)})</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><Phone size={14} className="text-primary-500" /> Contact Mobile</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.phone || '-'}</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><Mail size={14} className="text-primary-500" /> Email</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.email || '-'}</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><MapPin size={14} className="text-primary-500" /> Address</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.address || '-'}</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2"><Phone size={14} className="text-primary-500" /> Emergency Contact</p>
                      <p className="text-sm font-medium text-slate-800">{selectedPatient.emergency_contact || '-'}</p>
                    </div>
                  </div>

                  {/* Allergies Panel */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                    <div className="bg-gradient-to-r from-slate-50 to-slate-100/50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2"><AlertCircle size={16} className="text-yellow-500" /> Allergies & Warnings</h4>
                      <Button size="sm" variant="outline" icon={<Plus size={14} />} onClick={() => {
                        setNewAllergy('');
                        setAllergySeverity('moderate');
                        setEditingAllergyIndex(null);
                        setShowAllergyModal(true);
                      }}>Add Allergy</Button>
                    </div>
                    <div className="p-4">
                      {selectedPatient.allergies && selectedPatient.allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedPatient.allergies.map((allergy, index) => (
                            <div key={index} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${getSeverityColor(allergy.severity || 'moderate')} shadow-sm`}>
                              {getSeverityIcon(allergy.severity || 'moderate')}
                              <span className="text-sm font-medium">{allergy.name}</span>
                              <span className="text-xs opacity-70 capitalize">({allergy.severity || 'moderate'})</span>
                              <button onClick={() => handleEditAllergy(index)} className="ml-1 text-slate-400 hover:text-primary-600 transition-colors"><Edit2 size={12} /></button>
                              <button onClick={() => handleDeleteAllergy(index)} className="text-slate-400 hover:text-red-600 transition-colors"><X size={12} /></button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-slate-500">
                          <AlertCircle size={16} className="text-green-500" />
                          <p className="text-sm">No Known Active Allergies</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stats Cards */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-lg text-center hover:shadow-md transition-all cursor-pointer border border-blue-200/50" onClick={() => setActiveTab('history')}>
                      <p className="text-2xl font-bold text-blue-700">{selectedPatient.consultations?.length || 0}</p>
                      <p className="text-xs text-slate-600 uppercase tracking-wider flex items-center justify-center gap-1"><FileText size={12} className="text-blue-500" /> Consultation History</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-lg text-center hover:shadow-md transition-all cursor-pointer border border-purple-200/50" onClick={() => setActiveTab('appointments')}>
                      <p className="text-2xl font-bold text-purple-700">{selectedPatient.appointments?.filter(a => a.status === 'scheduled' || a.status === 'confirmed').length || 0}</p>
                      <p className="text-xs text-slate-600 uppercase tracking-wider flex items-center justify-center gap-1"><Calendar size={12} className="text-purple-500" /> Appointments Grid</p>
                    </div>
                    <div className="p-4 bg-gradient-to-br from-green-50 to-green-100/50 rounded-lg text-center hover:shadow-md transition-all cursor-pointer border border-green-200/50" onClick={() => setActiveTab('invoices')}>
                      <p className="text-2xl font-bold text-green-700">{selectedPatient.invoices?.filter(i => i.status === 'pending' || i.status === 'unpaid').length || 0}</p>
                      <p className="text-xs text-slate-600 uppercase tracking-wider flex items-center justify-center gap-1"><DollarSign size={12} className="text-green-500" /> Outstanding Invoices</p>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="border-b border-slate-200">
                    <div className="flex gap-2 overflow-x-auto">
                      {[
                        { id: 'info', label: 'Information', icon: User },
                        { id: 'history', label: 'Medical History', icon: History, count: medicalHistoryEntries.length || 0 },
                        { id: 'appointments', label: 'Appointments', icon: Calendar, count: selectedPatient.appointments?.length || 0 },
                        { id: 'prescriptions', label: 'Prescriptions', icon: Pill, count: selectedPatient.prescriptions?.length || 0 },
                        { id: 'invoices', label: 'Invoices', icon: CreditCard, count: selectedPatient.invoices?.length || 0 },
                      ].map(({ id, label, icon: Icon, count }) => (
                        <button key={id} onClick={() => setActiveTab(id as any)} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === id ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
                          <Icon size={16} /> {label}
                          {count !== undefined && <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activeTab === id ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-500'}`}>{count}</span>}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tab Content */}
                  <div className="min-h-[200px]">
                    {activeTab === 'info' && (
                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500 uppercase tracking-wider mb-1">CNIC</p><p className="text-sm font-medium text-slate-800">{selectedPatient.cnic || '-'}</p></div>
                          <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Gender</p><p className="text-sm font-medium text-slate-800 capitalize">{selectedPatient.gender || '-'}</p></div>
                          <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Blood Group</p><p className="text-sm font-medium text-slate-800">{selectedPatient.blood_group || '-'}</p></div>
                          <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Emergency Contact</p><p className="text-sm font-medium text-slate-800">{selectedPatient.emergency_contact || '-'}</p></div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-lg">
                          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2"><Heart size={14} className="text-red-400" /> Medical History</p>
                          {selectedPatient.medical_history ? (
                            <div className="space-y-2">
                              {(() => {
                                try {
                                  const entries = JSON.parse(selectedPatient.medical_history);
                                  if (Array.isArray(entries) && entries.length > 0) {
                                    return entries.map((entry: any, idx: number) => (
                                      <div key={idx} className={`p-3 rounded-lg border ${getMedicalStatusColor(entry.status)}`}>
                                        <div className="flex items-start justify-between">
                                          <div>
                                            <p className="text-sm font-medium text-slate-800">{entry.condition}</p>
                                            <p className="text-xs text-slate-500">Diagnosed: {entry.diagnosed_date || 'N/A'}</p>
                                          </div>
                                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getMedicalStatusColor(entry.status)}`}>
                                            {getStatusLabel(entry.status)}
                                          </span>
                                        </div>
                                        {entry.notes && <p className="text-xs text-slate-600 mt-1">{entry.notes}</p>}
                                      </div>
                                    ));
                                  }
                                } catch {
                                  return <p className="text-sm text-slate-800">{selectedPatient.medical_history}</p>;
                                }
                              })()}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500 italic">No medical history recorded</p>
                          )}
                        </div>
                        <div className="pt-4 border-t border-slate-100 text-xs text-slate-400">
                          <p>Registered: {formatDateTime(selectedPatient.created_at)}</p>
                          <p>Last Updated: {formatDateTime(selectedPatient.updated_at)}</p>
                        </div>
                      </div>
                    )}
                    {activeTab === 'history' && (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2"><ClipboardList size={16} className="text-primary-500" /> Medical History</h4>
                          <Button size="sm" icon={<Plus size={14} />} onClick={handleOpenMedicalHistoryModal}>Add Entry</Button>
                        </div>
                        {medicalHistoryEntries.length > 0 ? (
                          <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-2">
                            {medicalHistoryEntries.map((entry, index) => (
                              <div key={index} className={`p-4 border rounded-lg ${getMedicalStatusColor(entry.status)} hover:shadow-md transition-shadow`}>
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-sm font-semibold text-slate-800">{entry.condition}</span>
                                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getMedicalStatusColor(entry.status)}`}>
                                        {getStatusLabel(entry.status)}
                                      </span>
                                    </div>
                                    {entry.diagnosed_date && (
                                      <p className="text-xs text-slate-500 mt-1">Diagnosed: {formatDate(entry.diagnosed_date)}</p>
                                    )}
                                    {entry.notes && (
                                      <p className="text-sm text-slate-600 mt-2">{entry.notes}</p>
                                    )}
                                  </div>
                                  <div className="flex gap-1 ml-4">
                                    <button onClick={() => handleEditMedicalEntry(index)} className="p-1 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"><Edit2 size={14} /></button>
                                    <button onClick={() => handleDeleteMedicalEntry(index)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 size={14} /></button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <History size={32} className="mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-500 text-sm">No medical history entries</p>
                            <p className="text-xs text-slate-400">Click "Add Entry" to record medical conditions</p>
                          </div>
                        )}
                      </div>
                    )}
                    {activeTab === 'appointments' && (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-slate-700">Appointments</h4><Button size="sm" icon={<Plus size={14} />} onClick={() => { window.location.href = `/dashboard/appointments?patient=${selectedPatient.id}`; }}>Schedule</Button></div>
                        {selectedPatient.appointments && selectedPatient.appointments.length > 0 ? (
                          <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
                            {selectedPatient.appointments.map((apt) => (
                              <div key={apt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200">
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-slate-800">{apt.type || 'Consultation'}</p>
                                  <p className="text-xs text-slate-500 flex items-center gap-1"><Stethoscope size={12} /> Dr. {apt.doctor_name || 'Unknown'}</p>
                                  <p className="text-xs text-slate-400">{apt.date || 'No Date'} {apt.time ? `at ${apt.time}` : ''}</p>
                                  {apt.notes && <p className="text-xs text-slate-400 mt-0.5">{apt.notes}</p>}
                                </div>
                                <div className="text-right ml-4"><span className={`text-xs px-2 py-0.5 rounded ${getStatusBadge(apt.status)}`}>{getStatusLabel(apt.status)}</span></div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8"><Calendar size={32} className="mx-auto text-slate-300 mb-2" /><p className="text-slate-500 text-sm">No appointments found</p></div>
                        )}
                      </div>
                    )}
                    {activeTab === 'prescriptions' && (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-slate-700">Prescriptions</h4><Button size="sm" icon={<Plus size={14} />} onClick={() => { window.location.href = `/dashboard/prescriptions?patient=${selectedPatient.id}`; }}>New Prescription</Button></div>
                        {selectedPatient.prescriptions && selectedPatient.prescriptions.length > 0 ? (
                          <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
                            {selectedPatient.prescriptions.map((rx, index) => (
                              <div key={rx.id || index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200">
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-slate-800">{rx.diagnosis || 'N/A'}</p>
                                  <p className="text-xs text-slate-500 flex items-center gap-1"><Stethoscope size={12} /> Dr. {rx.doctor_name || 'Unknown'}</p>
                                  {rx.medications && rx.medications.length > 0 ? (
                                    <div className="flex flex-wrap gap-1 mt-1">{rx.medications.map((med, i) => (<span key={i} className="px-2 py-0.5 bg-primary-50 text-primary-600 text-xs rounded">{med}</span>))}</div>
                                  ) : (<span className="text-xs text-slate-400">No medications</span>)}
                                  {rx.notes && <p className="text-xs text-slate-400 mt-1">{rx.notes}</p>}
                                </div>
                                <div className="text-right ml-4"><p className="text-xs text-slate-400">{rx.date || 'No Date'}</p><span className={`text-xs px-2 py-0.5 rounded ${getStatusBadge(rx.status)}`}>{getStatusLabel(rx.status)}</span></div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8"><Pill size={32} className="mx-auto text-slate-300 mb-2" /><p className="text-slate-500 text-sm">No prescriptions found</p></div>
                        )}
                      </div>
                    )}
                    {activeTab === 'invoices' && (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-slate-700">Invoices</h4><Button size="sm" icon={<Plus size={14} />} onClick={() => { window.location.href = `/dashboard/billing?patient=${selectedPatient.id}`; }}>New Invoice</Button></div>
                        {selectedPatient.invoices && selectedPatient.invoices.length > 0 ? (
                          <div className="flex flex-col gap-2">
                            {selectedPatient.invoices.map((invoice) => (
                              <div key={invoice.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                                <div><p className="text-sm font-medium text-slate-800">Invoice #{invoice.invoice_number}</p><p className="text-xs text-slate-500">{invoice.date || 'No Date'}</p></div>
                                <div className="text-right"><p className="text-sm font-semibold text-slate-800">PKR {invoice.amount.toLocaleString()}</p><span className={`text-xs px-2 py-0.5 rounded ${getStatusBadge(invoice.status)}`}>{getStatusLabel(invoice.status)}</span></div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8"><CreditCard size={32} className="mx-auto text-slate-300 mb-2" /><p className="text-slate-500 text-sm">No invoices found</p></div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <Button variant="ghost" fullWidth onClick={handleCloseModal}>Close</Button>
                    {selectedPatient.is_active ? (
                      <Button variant="danger" fullWidth icon={<UserX size={16} />} onClick={() => { handleSoftDelete(selectedPatient); }}>Deactivate</Button>
                    ) : (
                      <Button variant="secondary" fullWidth icon={<UserCheck size={16} />} onClick={() => { handleRestore(selectedPatient); }}>Restore</Button>
                    )}
                  </div>
                </div>
              ) : (
                /* ========== REGISTER/EDIT FORM WITH DETAILED MEDICAL HISTORY ========== */
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                  {/* Form Header */}
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                    <div className="p-2 bg-primary-100 rounded-lg">
                      <UserPlus size={20} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">
                        {modalMode === 'create' ? 'Patient Registration Form' : 'Edit Patient Information'}
                      </h3>
                      <p className="text-xs text-slate-500">Fill in the details below to {modalMode === 'create' ? 'register a new patient' : 'update patient information'}</p>
                    </div>
                  </div>

                  {/* Personal Information Section */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <User size={16} className="text-primary-500" />
                      Personal Information
                      <span className="flex-1 border-t border-slate-200 ml-2"></span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={formData.full_name}
                            onChange={e => handleFieldChange('full_name', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.full_name ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                            placeholder="Enter patient's full name"
                          />
                        </div>
                        {formErrors.full_name && <p className="text-xs text-red-500 mt-1">{formErrors.full_name}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          CNIC <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">📄</span>
                          <input
                            type="text"
                            value={formData.cnic}
                            onChange={e => handleFieldChange('cnic', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.cnic ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                            placeholder="35201-1234567-1"
                          />
                        </div>
                        {formErrors.cnic && <p className="text-xs text-red-500 mt-1">{formErrors.cnic}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Phone <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="tel"
                            value={formData.phone}
                            onChange={e => handleFieldChange('phone', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.phone ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                            placeholder="+92 300 1234567"
                          />
                        </div>
                        {formErrors.phone && <p className="text-xs text-red-500 mt-1">{formErrors.phone}</p>}
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Email <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="email"
                            value={formData.email}
                            onChange={e => handleFieldChange('email', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.email ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                            placeholder="patient@example.com"
                          />
                        </div>
                        {formErrors.email && <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Date of Birth <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <Calendar size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="date"
                            value={formData.date_of_birth}
                            onChange={e => handleFieldChange('date_of_birth', e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 transition-all ${formErrors.date_of_birth ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'}`}
                          />
                        </div>
                        {formErrors.date_of_birth && <p className="text-xs text-red-500 mt-1">{formErrors.date_of_birth}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Gender <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <select
                            value={formData.gender}
                            onChange={e => handleFieldChange('gender', e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 appearance-none bg-white transition-all"
                          >
                            {GENDER_OPTIONS.map(g => (<option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Blood Group <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">🩸</span>
                          <select
                            value={formData.blood_group}
                            onChange={e => handleFieldChange('blood_group', e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 appearance-none bg-white transition-all"
                          >
                            <option value="">Select Blood Group</option>
                            {BLOOD_GROUP_OPTIONS.map(bg => (<option key={bg} value={bg}>{bg}</option>))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contact & Medical Information Section */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Building2 size={16} className="text-primary-500" />
                      Contact & Medical Information
                      <span className="flex-1 border-t border-slate-200 ml-2"></span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Address <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <MapPinned size={18} className="absolute left-3 top-3 text-slate-400" />
                          <textarea
                            value={formData.address}
                            onChange={e => handleFieldChange('address', e.target.value)}
                            rows={2}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none transition-all"
                            placeholder="Complete address"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Emergency Contact <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <PhoneCall size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={formData.emergency_contact}
                            onChange={e => handleFieldChange('emergency_contact', e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                            placeholder="Name and phone number"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          Known Allergies <span className="text-xs text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <AlertCircle size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={formData.allergies}
                            onChange={e => handleFieldChange('allergies', e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                            placeholder="Comma separated (e.g., Penicillin, Aspirin)"
                          />
                        </div>
                        <p className="text-xs text-slate-400 mt-1">Separate multiple allergies with commas</p>
                      </div>
                    </div>
                  </div>

                  {/* Detailed Medical History Section */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Heart size={16} className="text-red-400" />
                      Detailed Medical History
                      <span className="flex-1 border-t border-slate-200 ml-2"></span>
                    </h4>

                    {/* Medical History Entries List */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-500">Manage patient's medical conditions and history</p>
                        <Button
                          type="button"
                          size="sm"
                          icon={<Plus size={14} />}
                          onClick={handleOpenMedicalHistoryModal}
                        >
                          Add Condition
                        </Button>
                      </div>

                      {medicalHistoryEntries.length > 0 ? (
                        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                          {medicalHistoryEntries.map((entry, index) => (
                            <div key={index} className={`flex items-center justify-between p-3 rounded-lg border ${getMedicalStatusColor(entry.status)}`}>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-medium text-slate-800">{entry.condition}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getMedicalStatusColor(entry.status)}`}>
                                    {getStatusLabel(entry.status)}
                                  </span>
                                </div>
                                {entry.diagnosed_date && (
                                  <p className="text-xs text-slate-500">Diagnosed: {formatDate(entry.diagnosed_date)}</p>
                                )}
                                {entry.notes && (
                                  <p className="text-xs text-slate-600 mt-1">{entry.notes}</p>
                                )}
                              </div>
                              <div className="flex gap-1 ml-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditMedicalEntry(index)}
                                  className="p-1 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMedicalEntry(index)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                          <Heart size={24} className="mx-auto text-slate-300 mb-1" />
                          <p className="text-sm text-slate-500">No medical history entries</p>
                          <p className="text-xs text-slate-400">Click "Add Condition" to record medical history</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex gap-3 pt-4 border-t border-slate-200">
                    <Button type="button" variant="ghost" fullWidth onClick={handleCloseModal} className="hover:bg-slate-100 transition-colors">
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      fullWidth
                      loading={formLoading}
                      className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all duration-200"
                    >
                      {modalMode === 'create' ? (
                        <span className="flex items-center gap-2">
                          <UserPlus size={18} />
                          Register Patient
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Edit2 size={18} />
                          Save Changes
                        </span>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Allergy Modal */}
      {showAllergyModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAllergyModal(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <AlertCircle size={20} className="text-yellow-500" />
                {editingAllergyIndex !== null ? 'Edit Allergy' : 'Add Allergy'}
              </h3>
              <button onClick={() => setShowAllergyModal(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"><X size={20} /></button>
            </div>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Allergy Name <span className="text-red-500">*</span></label>
                <input type="text" value={newAllergy} onChange={e => setNewAllergy(e.target.value)} className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all" placeholder="e.g., Penicillin, Peanuts, Dust" autoFocus />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Severity <span className="text-red-500">*</span></label>
                <select value={allergySeverity} onChange={e => setAllergySeverity(e.target.value as any)} className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 appearance-none bg-white transition-all">
                  <option value="mild">🟢 Mild</option>
                  <option value="moderate">🟡 Moderate</option>
                  <option value="severe">🔴 Severe</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="ghost" fullWidth onClick={() => setShowAllergyModal(false)}>Cancel</Button>
                <Button type="button" fullWidth onClick={handleAddAllergy} icon={<Plus size={14} />} className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-lg shadow-primary-500/25">
                  {editingAllergyIndex !== null ? 'Update Allergy' : 'Add Allergy'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Medical History Entry Modal */}
      {showMedicalHistoryModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => {
            setShowMedicalHistoryModal(false);
            setEditingEntryIndex(null);
            setNewMedicalEntry({ condition: '', diagnosed_date: '', status: 'active', notes: '' });
          }} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Heart size={20} className="text-red-500" />
                {editingEntryIndex !== null ? 'Edit Medical History Entry' : 'Add Medical History Entry'}
              </h3>
              <button onClick={() => {
                setShowMedicalHistoryModal(false);
                setEditingEntryIndex(null);
                setNewMedicalEntry({ condition: '', diagnosed_date: '', status: 'active', notes: '' });
              }} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Condition / Disease <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newMedicalEntry.condition}
                  onChange={e => setNewMedicalEntry(prev => ({ ...prev, condition: e.target.value }))}
                  className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                  placeholder="e.g., Diabetes, Hypertension, Asthma"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Diagnosed Date <span className="text-xs text-slate-400">(Optional)</span>
                </label>
                <input
                  type="date"
                  value={newMedicalEntry.diagnosed_date}
                  onChange={e => setNewMedicalEntry(prev => ({ ...prev, diagnosed_date: e.target.value }))}
                  className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Status <span className="text-red-500">*</span>
                </label>
                <select
                  value={newMedicalEntry.status}
                  onChange={e => setNewMedicalEntry(prev => ({ ...prev, status: e.target.value as any }))}
                  className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 appearance-none bg-white transition-all"
                >
                  <option value="active">🔴 Active</option>
                  <option value="managed">🟣 Managed</option>
                  <option value="resolved">🟢 Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Notes <span className="text-xs text-slate-400">(Optional)</span>
                </label>
                <textarea
                  value={newMedicalEntry.notes}
                  onChange={e => setNewMedicalEntry(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 resize-none transition-all"
                  placeholder="Additional details about the condition..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={() => {
                    setShowMedicalHistoryModal(false);
                    setEditingEntryIndex(null);
                    setNewMedicalEntry({ condition: '', diagnosed_date: '', status: 'active', notes: '' });
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  fullWidth
                  onClick={handleAddMedicalEntry}
                  icon={editingEntryIndex !== null ? <Save size={14} /> : <Plus size={14} />}
                  className="bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-lg shadow-primary-500/25"
                >
                  {editingEntryIndex !== null ? 'Update Entry' : 'Add Entry'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}