// src/pages/dashboard/DoctorsPage.tsx

import { useState, useEffect } from 'react';
import {
  UserCheck,
  Search,
  Plus,
  Edit2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Award,
  DollarSign,
  Clock,
  Loader2,
  Filter,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  CheckCircle,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getDoctors,
  createDoctor,
  updateDoctor,
  getDoctorSpecializations,
} from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import type { Doctor } from '../../types';
import { getErrorMessage } from '../../utils';

const ITEMS_PER_PAGE = 10;

const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

interface TimeSlot {
  day: string;
  start: string;
  end: string;
}

export default function DoctorsPage() {
  const { toasts, addToast, removeToast } = useToast();

  // State
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [specializationFilter, setSpecializationFilter] = useState('all');
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Time slots state
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    full_name: '',
    specialization: '',
    qualifications: '',
    license_number: '',
    consultation_fee: '',
    is_available: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Fetch doctors with error handling
  const fetchDoctors = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const data = await getDoctors({
        search: searchQuery,
        isAvailable: statusFilter === 'all' ? undefined : statusFilter === 'available',
        specialization: specializationFilter === 'all' ? undefined : specializationFilter,
      });
      setDoctors(data || []);
    } catch (err: any) {
      const handled = handleApiError(err, 'DoctorsPage');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load doctors');
        addToast('error', 'Failed to load doctors');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch specializations with error handling
  const fetchSpecializations = async () => {
    try {
      const data = await getDoctorSpecializations();
      setSpecializations(data || []);
    } catch (err: any) {
      const handled = handleApiError(err, 'fetchSpecializations');
      if (!handled) {
        console.error('Failed to load specializations:', err);
      }
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchSpecializations();
  }, [searchQuery, statusFilter, specializationFilter]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, specializationFilter]);

  // Handle refresh
  const handleRefresh = () => {
    fetchDoctors(false);
  };

  // Form handlers
  const resetForm = () => {
    setFormData({
      full_name: '',
      specialization: '',
      qualifications: '',
      license_number: '',
      consultation_fee: '',
      is_available: true,
    });
    setTimeSlots([]);
    setFormErrors({});
  };

  const handleOpenCreate = async () => {
    resetForm();
    setModalMode('create');
    setSelectedDoctor(null);
    setShowModal(true);
  };

  const handleOpenEdit = (doctor: Doctor) => {
    setFormData({
      full_name: doctor.full_name || '',
      specialization: doctor.specialization,
      qualifications: (doctor.qualifications || []).join(', '),
      license_number: doctor.license_number || '',
      consultation_fee: doctor.consultation_fee?.toString() || '',
      is_available: doctor.is_available,
    });

    if (doctor.availability) {
      const slots: TimeSlot[] = [];
      DAYS_OF_WEEK.forEach(day => {
        const daySlots = (doctor.availability as any)?.[day] || [];
        daySlots.forEach((slot: any) => {
          slots.push({
            day: day,
            start: slot.start || '09:00',
            end: slot.end || '17:00',
          });
        });
      });
      setTimeSlots(slots.length > 0 ? slots : [{ day: 'monday', start: '09:00', end: '17:00' }]);
    } else {
      setTimeSlots([{ day: 'monday', start: '09:00', end: '17:00' }]);
    }

    setSelectedDoctor(doctor);
    setModalMode('edit');
    setShowModal(true);
  };

  const handleOpenView = async (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setModalMode('view');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedDoctor(null);
    resetForm();
    setDeleteConfirm(null);
  };

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.full_name.trim()) {
      errors.full_name = 'Doctor full name is required';
    }

    if (!formData.specialization.trim()) {
      errors.specialization = 'Specialization is required';
    }

    if (!formData.license_number.trim()) {
      errors.license_number = 'License number is required';
    }

    if (formData.consultation_fee) {
      const fee = parseFloat(formData.consultation_fee);
      if (isNaN(fee) || fee < 0) {
        errors.consultation_fee = 'Invalid consultation fee';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ---- Time slot handlers -------------------------------------------
  const handleAddSlot = () => {
    setTimeSlots([...timeSlots, { day: 'monday', start: '09:00', end: '17:00' }]);
  };

  const handleRemoveSlot = (index: number) => {
    setTimeSlots(timeSlots.filter((_, i) => i !== index));
  };

  const handleSlotChange = (index: number, field: keyof TimeSlot, value: string) => {
    const newSlots = [...timeSlots];
    newSlots[index] = { ...newSlots[index], [field]: value };
    setTimeSlots(newSlots);
  };

  // ---- Create doctor with NEW profile (NOT current user) -----------------
  const createDoctorWithProfile = async () => {
    try {
      // Create a NEW profile for the doctor (not the current user)
      const profileId = crypto.randomUUID();
      const staffId = `DOC-${String(Date.now()).slice(-6)}`;

      // Create new profile
      const { data: newProfile, error: createProfileError } = await supabase
        .from('profiles')
        .insert({
          id: profileId,
          full_name: formData.full_name.trim(),
          role: 'doctor',
          staff_id: staffId,
          email_verified: true,
          created_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      if (createProfileError) {
        console.error('Profile creation error:', createProfileError);
        const handled = handleApiError(createProfileError, 'createProfile');
        if (!handled) {
          throw new Error('Failed to create profile: ' + createProfileError.message);
        }
      }

      if (!newProfile) {
        throw new Error('No profile returned');
      }

      // Build availability object from time slots
      const availability: Record<string, any> = {};
      DAYS_OF_WEEK.forEach(day => {
        availability[day] = timeSlots
          .filter(slot => slot.day === day)
          .map(slot => ({ start: slot.start, end: slot.end }));
      });

      // Create doctor with the new profile
      const doctorData = {
        profile_id: newProfile.id,
        specialization: formData.specialization.trim(),
        qualifications: formData.qualifications ? formData.qualifications.split(',').map(q => q.trim()).filter(Boolean) : [],
        license_number: formData.license_number.trim(),
        consultation_fee: parseFloat(formData.consultation_fee) || 0,
        is_available: formData.is_available,
        availability: availability,
      };

      const { error: doctorError } = await supabase
        .from('doctors')
        .insert(doctorData);

      if (doctorError) {
        console.error('Doctor creation error:', doctorError);
        const handled = handleApiError(doctorError, 'createDoctor');
        if (!handled) {
          throw new Error('Failed to create doctor: ' + doctorError.message);
        }
      }

      addToast('success', `Doctor created successfully! Staff ID: ${staffId}`);
      return true;
    } catch (err) {
      console.error('Error in createDoctorWithProfile:', err);
      throw err;
    }
  };

  // ---- Delete handler -------------------------------------------------
  const handleDeleteDoctor = async (doctorId: string) => {
    try {
      setFormLoading(true);

      // Delete appointments first
      const { error: apptError } = await supabase
        .from('appointments')
        .delete()
        .eq('doctor_id', doctorId);

      if (apptError) {
        const handled = handleApiError(apptError, 'deleteAppointments');
        if (!handled) throw apptError;
      }

      // Delete doctor
      const { error } = await supabase
        .from('doctors')
        .delete()
        .eq('id', doctorId);

      if (error) {
        const handled = handleApiError(error, 'deleteDoctor');
        if (!handled) throw error;
      }

      addToast('success', 'Doctor deleted successfully!');
      setDeleteConfirm(null);
      fetchDoctors(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleDeleteDoctor');
      if (!handled) {
        addToast('error', getErrorMessage(err, 'Failed to delete doctor'));
      }
    } finally {
      setFormLoading(false);
    }
  };

  // Form submit with error handling
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setFormLoading(true);

      if (modalMode === 'create') {
        await createDoctorWithProfile();
        handleCloseModal();
        fetchDoctors(false);
      } else if (modalMode === 'edit' && selectedDoctor) {
        // Build availability object
        const availability: Record<string, any> = {};
        DAYS_OF_WEEK.forEach(day => {
          availability[day] = timeSlots
            .filter(slot => slot.day === day)
            .map(slot => ({ start: slot.start, end: slot.end }));
        });

        const doctorData = {
          profile_id: selectedDoctor.profile_id || '',
          specialization: formData.specialization.trim(),
          qualifications: formData.qualifications
            ? formData.qualifications.split(',').map(q => q.trim()).filter(Boolean)
            : [],
          license_number: formData.license_number.trim(),
          consultation_fee: parseFloat(formData.consultation_fee) || 0,
          is_available: formData.is_available,
          availability: availability,
        };

        if (formData.full_name && selectedDoctor.full_name !== formData.full_name) {
          const { error: profileError } = await supabase
            .from('profiles')
            .update({ full_name: formData.full_name.trim() })
            .eq('id', selectedDoctor.profile_id);

          if (profileError) {
            const handled = handleApiError(profileError, 'updateProfile');
            if (!handled) throw profileError;
          }
        }

        await updateDoctor(selectedDoctor.id, doctorData);
        addToast('success', 'Doctor profile updated successfully');
      }

      handleCloseModal();
      fetchDoctors(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSubmit');
      if (!handled) {
        addToast('error', getErrorMessage(err, 'Failed to save doctor'));
      }
    } finally {
      setFormLoading(false);
    }
  };

  // Toggle availability with error handling
  const handleToggleAvailability = async (doctor: Doctor) => {
    try {
      await updateDoctor(doctor.id, { is_available: !doctor.is_available });
      addToast('success', `Doctor ${doctor.is_available ? 'deactivated' : 'activated'} successfully`);
      fetchDoctors(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'toggleAvailability');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update doctor');
      }
    }
  };

  // Form field change
  const handleFieldChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  // Filter doctors for display (client-side pagination)
  const paginatedDoctors = doctors.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(doctors.length / ITEMS_PER_PAGE);

  // Format time for display
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading doctors...</p>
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
            <UserCheck size={28} className="text-primary-600" />
            Doctor Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage doctor profiles and availability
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
            Add Doctor
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, specialization, license..."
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
            <option value="all">All Status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>

          <select
            value={specializationFilter}
            onChange={e => setSpecializationFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
          >
            <option value="all">All Specializations</option>
            {specializations.map(spec => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Doctors Grid */}
      {doctors.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <UserCheck size={48} className="text-slate-300 mb-4" />
          <p className="text-slate-600 font-medium mb-1">No doctors found</p>
          <p className="text-slate-500 text-sm mb-4">
            {searchQuery || specializationFilter !== 'all'
              ? 'Try adjusting your search criteria'
              : 'Add a doctor to get started'}
          </p>
          <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
            Add Doctor
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedDoctors.map(doctor => (
              <Card key={doctor.id} className="relative">
                {/* Status Badge */}
                <div className="absolute top-4 right-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${doctor.is_available
                    ? 'bg-secondary-100 text-secondary-700'
                    : 'bg-slate-100 text-slate-600'
                    }`}>
                    {doctor.is_available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                {/* Doctor Info */}
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 text-lg font-bold">
                      {(doctor.full_name || doctor.specialization)[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <h3 className="font-semibold text-slate-800 truncate">
                      {doctor.full_name || 'Unassigned'}
                    </h3>
                    <p className="text-sm text-primary-600">{doctor.specialization}</p>
                    {doctor.staff_id && (
                      <p className="text-xs text-slate-400 font-mono">{doctor.staff_id}</p>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Award size={14} className="text-slate-400" />
                    <span className="truncate">{doctor.license_number}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <DollarSign size={14} className="text-slate-400" />
                    <span>PKR {doctor.consultation_fee?.toLocaleString() || 0}</span>
                  </div>
                </div>

                {/* Qualifications */}
                {doctor.qualifications && doctor.qualifications.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs text-slate-500 mb-1">Qualifications:</p>
                    <div className="flex flex-wrap gap-1">
                      {doctor.qualifications.slice(0, 3).map((qual, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">
                          {qual}
                        </span>
                      ))}
                      {doctor.qualifications.length > 3 && (
                        <span className="text-xs text-slate-400">
                          +{doctor.qualifications.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions - 4 buttons */}
                <div className="grid grid-cols-4 gap-1 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenView(doctor)}
                    className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    title="View Doctor"
                  >
                    <Eye size={14} /> View
                  </button>
                  <button
                    onClick={() => handleOpenEdit(doctor)}
                    className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Edit Doctor"
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(doctor.id)}
                    className="flex items-center justify-center gap-1 px-2 py-2 text-xs text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                    title="Delete Doctor"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                  <button
                    onClick={() => handleToggleAvailability(doctor)}
                    className={`flex items-center justify-center gap-1 px-2 py-2 text-xs rounded-lg transition-colors ${doctor.is_available
                      ? 'text-amber-600 hover:bg-amber-50'
                      : 'text-secondary-600 hover:bg-secondary-50'
                      }`}
                    title={doctor.is_available ? 'Deactivate' : 'Activate'}
                  >
                    {doctor.is_available ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                    {doctor.is_available ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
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
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-danger-100 rounded-full">
                <AlertCircle size={24} className="text-danger-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Delete Doctor</h3>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete this doctor? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="w-full"
                loading={formLoading}
                onClick={() => handleDeleteDoctor(deleteConfirm)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {modalMode === 'create' && 'Add New Doctor'}
                {modalMode === 'edit' && 'Edit Doctor Profile'}
                {modalMode === 'view' && 'Doctor Details'}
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
              {modalMode === 'view' && selectedDoctor ? (
                <div className="flex flex-col gap-6">
                  {/* Doctor Header */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-700 text-2xl font-bold">
                        {(selectedDoctor.full_name || selectedDoctor.specialization)[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-slate-800">
                        {selectedDoctor.full_name || 'Unassigned Doctor'}
                      </h3>
                      <p className="text-primary-600">{selectedDoctor.specialization}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-semibold ${selectedDoctor.is_available
                        ? 'bg-secondary-100 text-secondary-700'
                        : 'bg-slate-100 text-slate-600'
                        }`}>
                        {selectedDoctor.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Staff ID</p>
                      <p className="text-sm font-medium text-slate-800 font-mono">
                        {selectedDoctor.staff_id || 'Unassigned'}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">License Number</p>
                      <p className="text-sm font-medium text-slate-800">{selectedDoctor.license_number}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Consultation Fee</p>
                      <p className="text-sm font-medium text-slate-800">
                        PKR {selectedDoctor.consultation_fee?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Status</p>
                      <p className="text-sm font-medium text-slate-800">
                        {selectedDoctor.is_available ? 'Available for appointments' : 'Not available'}
                      </p>
                    </div>
                  </div>

                  {/* Qualifications */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Qualifications</p>
                    {selectedDoctor.qualifications && selectedDoctor.qualifications.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedDoctor.qualifications.map((qual, i) => (
                          <span key={i} className="px-3 py-1 bg-white border border-slate-200 text-slate-700 text-sm rounded-lg">
                            {qual}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No qualifications recorded</p>
                    )}
                  </div>

                  {/* Availability Schedule */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Clock size={14} /> Weekly Schedule
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {DAYS_OF_WEEK.map(day => {
                        const slots = selectedDoctor.availability?.[day as keyof typeof selectedDoctor.availability] || [];
                        return (
                          <div key={day} className="p-2 bg-white rounded-lg border border-slate-100">
                            <p className="text-xs font-medium text-slate-600 capitalize mb-1">{day}</p>
                            {slots.length > 0 ? (
                              <div className="flex flex-col gap-0.5">
                                {slots.map((slot: { start: string; end: string }, i: number) => (
                                  <p key={i} className="text-xs text-slate-500">
                                    {formatTime(slot.start)} - {formatTime(slot.end)}
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400">Off</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      className="flex-1"
                      icon={<Edit2 size={16} />}
                      onClick={() => handleOpenEdit(selectedDoctor)}
                    >
                      Edit Profile
                    </Button>
                    <Button
                      variant={selectedDoctor.is_available ? 'secondary' : 'primary'}
                      className="flex-1"
                      icon={selectedDoctor.is_available ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                      onClick={() => {
                        handleToggleAvailability(selectedDoctor);
                        handleCloseModal();
                      }}
                    >
                      {selectedDoctor.is_available ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      variant="danger"
                      className="flex-1"
                      icon={<Trash2 size={16} />}
                      onClick={() => {
                        handleCloseModal();
                        setDeleteConfirm(selectedDoctor.id);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  {/* Doctor Full Name */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Doctor Full Name <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={e => handleFieldChange('full_name', e.target.value)}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.full_name ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="Dr. John Doe"
                    />
                    {formErrors.full_name && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.full_name}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-1">
                      A new staff profile will be created for this doctor
                    </p>
                  </div>

                  {/* Specialization */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Specialization <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.specialization}
                      onChange={e => handleFieldChange('specialization', e.target.value)}
                      list="specializations"
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.specialization ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="e.g., Cardiology, Neurology, General Medicine"
                    />
                    <datalist id="specializations">
                      {specializations.map(spec => (
                        <option key={spec} value={spec} />
                      ))}
                    </datalist>
                    {formErrors.specialization && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.specialization}</p>
                    )}
                  </div>

                  {/* License Number */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      License Number <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.license_number}
                      onChange={e => handleFieldChange('license_number', e.target.value)}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.license_number ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="PMDC-12345"
                    />
                    {formErrors.license_number && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.license_number}</p>
                    )}
                  </div>

                  {/* Qualifications */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Qualifications
                    </label>
                    <input
                      type="text"
                      value={formData.qualifications}
                      onChange={e => handleFieldChange('qualifications', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      placeholder="MBBS, FCPS, MRCP (comma separated)"
                    />
                    <p className="text-xs text-slate-400 mt-1">Separate multiple qualifications with commas</p>
                  </div>

                  {/* Consultation Fee */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Consultation Fee (PKR)
                    </label>
                    <input
                      type="number"
                      value={formData.consultation_fee}
                      onChange={e => handleFieldChange('consultation_fee', e.target.value)}
                      min="0"
                      step="100"
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.consultation_fee ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="1500"
                    />
                    {formErrors.consultation_fee && (
                      <p className="text-xs text-danger-500 mt-1">{formErrors.consultation_fee}</p>
                    )}
                  </div>

                  {/* Time Slots / Availability */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">
                      Weekly Schedule <span className="text-slate-400 text-xs font-normal">(Add time slots for each day)</span>
                    </label>
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                      {timeSlots.map((slot, index) => (
                        <div key={index} className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <select
                            value={slot.day}
                            onChange={e => handleSlotChange(index, 'day', e.target.value)}
                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                          >
                            {DAYS_OF_WEEK.map(day => (
                              <option key={day} value={day}>{day.charAt(0).toUpperCase() + day.slice(1)}</option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1">
                            <input
                              type="time"
                              value={slot.start}
                              onChange={e => handleSlotChange(index, 'start', e.target.value)}
                              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 w-24"
                            />
                            <span className="text-slate-400 text-sm">to</span>
                            <input
                              type="time"
                              value={slot.end}
                              onChange={e => handleSlotChange(index, 'end', e.target.value)}
                              className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 w-24"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            {timeSlots.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSlot(index)}
                                className="text-xs text-danger-600 hover:text-danger-700 font-medium"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={<Plus size={14} />}
                        onClick={handleAddSlot}
                        className="w-full"
                      >
                        Add Slot
                      </Button>
                    </div>
                  </div>

                  {/* Availability */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleFieldChange('is_available', !formData.is_available)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${formData.is_available ? 'bg-secondary-500' : 'bg-slate-300'
                        }`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${formData.is_available ? 'left-7' : 'left-1'
                          }`}
                      />
                    </button>
                    <span className="text-sm text-slate-700">
                      {formData.is_available ? 'Available for appointments' : 'Not available'}
                    </span>
                  </div>

                  {/* Submit */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full"
                      onClick={handleCloseModal}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="w-full"
                      loading={formLoading}
                      icon={formLoading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                    >
                      {modalMode === 'create' ? 'Add Doctor' : 'Save Changes'}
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