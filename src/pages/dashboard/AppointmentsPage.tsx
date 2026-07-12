import { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  User,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
  Filter,
  RefreshCw,
  Edit2,
  Eye,
  Trash2,
  Clock,
  Stethoscope,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import {
  getAppointments,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  checkTimeSlotAvailability,
} from '../../services/hospitalService';
import { getPatients } from '../../services/hospitalService';
import { getDoctors } from '../../services/hospitalService';
import type { Appointment, Patient, Doctor, AppointmentStatus, AppointmentType } from '../../types';
import { getErrorMessage } from '../../utils';

const STATUS_COLORS: Record<AppointmentStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-green-100 text-green-700',
  in_progress: 'bg-amber-100 text-amber-700',
  completed: 'bg-slate-100 text-slate-700',
  cancelled: 'bg-red-100 text-red-700',
  no_show: 'bg-slate-200 text-slate-500',
};

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: 'Scheduled',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
};

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'
];

export default function AppointmentsPage() {
  const { toasts, addToast, removeToast } = useToast();

  // State
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  // Calendar view state
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  // Filter state
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Delete confirmation state (for list view delete)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    start_time: '',
    end_time: '',
    type: 'consultation' as AppointmentType,
    notes: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Fetch data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [appointmentsData, patientsData, doctorsData] = await Promise.all([
        getAppointments({ startDate: getMonthStart(currentDate), endDate: getMonthEnd(currentDate) }),
        getPatients({ isActive: true }),
        getDoctors({ isAvailable: true }),
      ]);
      setAppointments(appointmentsData);
      setPatients(patientsData.data || []);
      setDoctors(doctorsData || []);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentDate]);

  // Calendar helpers
  function getMonthStart(date: Date): string {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    return start.toISOString().split('T')[0];
  }

  function getMonthEnd(date: Date): string {
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return end.toISOString().split('T')[0];
  }

  function getDaysInMonth(date: Date): Date[] {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: Date[] = [];

    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      days.push(new Date(year, month, -i));
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push(new Date(year, month + 1, i));
    }

    return days;
  }

  function formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  function getAppointmentsForDate(date: Date): Appointment[] {
    const dateStr = formatDate(date);
    return appointments
      .filter(apt => apt.appointment_date === dateStr)
      .filter(apt => statusFilter === 'all' || apt.status === statusFilter);
  }

  function formatTime(time: string): string {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  }

  // Navigation
  const goToPrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(null);
  };

  // Modal handlers
  const resetForm = () => {
    setFormData({
      patient_id: '',
      doctor_id: '',
      appointment_date: selectedDate || new Date().toISOString().split('T')[0],
      start_time: '',
      end_time: '',
      type: 'consultation',
      notes: '',
    });
    setFormErrors({});
  };

  const handleOpenCreate = (date?: string, time?: string) => {
    resetForm();
    if (date) {
      setFormData(prev => ({ ...prev, appointment_date: date }));
    }
    if (time) {
      setFormData(prev => ({
        ...prev,
        start_time: time,
        end_time: calculateEndTime(time),
      }));
    }
    setModalMode('create');
    setSelectedAppointment(null);
    setShowModal(true);
  };

  const handleOpenEdit = (appointment: Appointment) => {
    setFormData({
      patient_id: appointment.patient_id,
      doctor_id: appointment.doctor_id,
      appointment_date: appointment.appointment_date,
      start_time: appointment.start_time?.slice(0, 5) || '',
      end_time: appointment.end_time?.slice(0, 5) || '',
      type: appointment.type,
      notes: appointment.notes || '',
    });
    setSelectedAppointment(appointment);
    setModalMode('edit');
    setShowModal(true);
  };

  const handleOpenView = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setModalMode('view');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedAppointment(null);
    resetForm();
    setDeleteConfirm(null);
  };

  function calculateEndTime(startTime: string): string {
    if (!startTime) return '';
    const [hours, minutes] = startTime.split(':').map(Number);
    const endMinutes = hours * 60 + minutes + 30;
    const endHours = Math.floor(endMinutes / 60);
    const endMins = endMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
  }

  // ---- Delete Appointment Handler (for list view) -------------------------
  const handleDeleteAppointment = async (appointmentId: string) => {
    try {
      setFormLoading(true);

      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', appointmentId);

      if (error) throw error;

      addToast('success', 'Appointment deleted successfully!');
      setDeleteConfirm(null);
      fetchData();
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to delete appointment'));
    } finally {
      setFormLoading(false);
    }
  };

  // ---- Toggle Status Handler (Confirmed <-> Cancelled) --------------------
  const handleToggleStatus = async (appointment: Appointment) => {
    try {
      const newStatus = appointment.status === 'cancelled' ? 'confirmed' : 'cancelled';
      await updateAppointmentStatus(appointment.id, newStatus);
      addToast('success', `Appointment ${STATUS_LABELS[newStatus].toLowerCase()}`);
      fetchData();
      if (modalMode === 'view') {
        // Update the selected appointment data
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to update status'));
    }
  };

  // ---- Confirm Appointment Handler ----------------------------------------
  const handleConfirmAppointment = async (appointment: Appointment) => {
    try {
      await updateAppointmentStatus(appointment.id, 'confirmed');
      addToast('success', 'Appointment confirmed successfully');
      fetchData();
      if (modalMode === 'view') {
        setSelectedAppointment(prev => prev ? { ...prev, status: 'confirmed' } : null);
      }
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to confirm appointment'));
    }
  };

  // ---- Cancel Appointment Handler -----------------------------------------
  const handleCancelAppointment = async (appointment: Appointment) => {
    try {
      await updateAppointmentStatus(appointment.id, 'cancelled');
      addToast('success', 'Appointment cancelled successfully');
      fetchData();
      if (modalMode === 'view') {
        setSelectedAppointment(prev => prev ? { ...prev, status: 'cancelled' } : null);
      }
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to cancel appointment'));
    }
  };

  // Form validation
  const validateForm = async (): Promise<boolean> => {
    const errors: Record<string, string> = {};

    if (!formData.patient_id) {
      errors.patient_id = 'Please select a patient';
    }

    if (!formData.doctor_id) {
      errors.doctor_id = 'Please select a doctor';
    }

    if (!formData.appointment_date) {
      errors.appointment_date = 'Please select a date';
    }

    if (!formData.start_time) {
      errors.start_time = 'Please select a start time';
    }

    if (!formData.end_time) {
      errors.end_time = 'Please select an end time';
    }

    const appointmentDate = new Date(formData.appointment_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (appointmentDate < today && modalMode === 'create') {
      errors.appointment_date = 'Cannot book appointments in the past';
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) return false;

    try {
      const isAvailable = await checkTimeSlotAvailability(
        formData.doctor_id,
        formData.appointment_date,
        formData.start_time,
        formData.end_time,
        modalMode === 'edit' ? selectedAppointment?.id : undefined
      );
      if (!isAvailable) {
        errors.doctor_id = 'This time slot is already booked. Please choose another time.';
        setFormErrors(errors);
        return false;
      }
    } catch (err) {
      console.error('Error checking availability:', err);
    }

    return true;
  };

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = await validateForm();
    if (!isValid) return;

    try {
      setFormLoading(true);

      if (modalMode === 'create') {
        await createAppointment(formData);
        addToast('success', 'Appointment booked successfully');
      } else if (modalMode === 'edit' && selectedAppointment) {
        await updateAppointment(selectedAppointment.id, formData);
        addToast('success', 'Appointment updated successfully');
      }

      handleCloseModal();
      fetchData();
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to save appointment'));
    } finally {
      setFormLoading(false);
    }
  };

  // Update status
  const handleStatusChange = async (appointment: Appointment, newStatus: AppointmentStatus) => {
    try {
      await updateAppointmentStatus(appointment.id, newStatus);
      addToast('success', `Appointment ${STATUS_LABELS[newStatus].toLowerCase()}`);
      fetchData();
      if (modalMode === 'view') {
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const days = getDaysInMonth(currentDate);
  const today = formatDate(new Date());

  // Helper function to get doctor name
  const getDoctorName = (doctor: Doctor | undefined) => {
    if (!doctor) return 'Unknown';
    return doctor.full_name || doctor.specialization || 'Unknown';
  };

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon size={28} className="text-primary-600" />
            Appointment Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Schedule and manage patient appointments
          </p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => handleOpenCreate()}>
          Book Appointment
        </Button>
      </div>

      {/* Calendar Controls */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={goToPrevMonth}>
            <ChevronLeft size={16} />
          </Button>
          <h2 className="text-lg font-semibold text-slate-800 min-w-[180px] text-center">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <Button variant="ghost" size="sm" onClick={goToNextMonth}>
            <ChevronRight size={16} />
          </Button>
        </div>

        <Button variant="outline" size="sm" onClick={goToToday}>
          Today
        </Button>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="all">All Status</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 text-sm font-medium ${viewMode === 'calendar' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            Calendar
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 text-sm font-medium ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            List
          </button>
        </div>

        <Button variant="ghost" size="sm" icon={<RefreshCw size={14} />} onClick={fetchData}>
          Refresh
        </Button>
      </Card>

      {/* Calendar View */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
        </div>
      ) : viewMode === 'calendar' ? (
        <Card padding="none">
          <div className="grid grid-cols-7 border-b border-slate-100">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day, i) => {
              const dateStr = formatDate(day);
              const isCurrentMonth = day.getMonth() === currentDate.getMonth();
              const isToday = dateStr === today;
              const dayAppointments = getAppointmentsForDate(day);

              return (
                <div
                  key={i}
                  className={`min-h-[100px] border-b border-r border-slate-100 p-1 ${isCurrentMonth ? 'bg-white' : 'bg-slate-50'
                    } ${selectedDate === dateStr ? 'ring-2 ring-primary-500 ring-inset' : ''}`}
                  onClick={() => setSelectedDate(dateStr)}
                >
                  <div className={`text-sm font-medium mb-1 ${isToday ? 'bg-primary-600 text-white rounded-full w-6 h-6 flex items-center justify-center' :
                    isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
                    }`}>
                    {day.getDate()}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {dayAppointments.slice(0, 3).map(apt => (
                      <button
                        key={apt.id}
                        onClick={(e) => { e.stopPropagation(); handleOpenView(apt); }}
                        className={`text-xs px-1.5 py-0.5 rounded truncate text-left ${STATUS_COLORS[apt.status]
                          }`}
                      >
                        {apt.start_time?.slice(0, 5)} {apt.patient?.full_name?.split(' ')[0]}
                      </button>
                    ))}
                    {dayAppointments.length > 3 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelectedDate(dateStr); }}
                        className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                      >
                        +{dayAppointments.length - 3} more
                      </button>
                    )}
                  </div>
                  {dayAppointments.length === 0 && isCurrentMonth && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpenCreate(dateStr); }}
                      className="text-xs text-slate-300 hover:text-primary-600 mt-1"
                    >
                      + Add
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Date', 'Time', 'Patient', 'Doctor', 'Type', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments
                  .filter(apt => statusFilter === 'all' || apt.status === statusFilter)
                  .slice(0, 20)
                  .map(apt => (
                    <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 text-sm text-slate-800">
                        {new Date(apt.appointment_date).toLocaleDateString('en-PK', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">
                        {formatTime(apt.start_time)}
                      </td>
                      <td className="px-5 py-3 text-sm font-medium text-slate-800">
                        {apt.patient?.full_name || 'Unknown'}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600">
                        {getDoctorName(apt.doctor)}
                      </td>
                      <td className="px-5 py-3 text-sm text-slate-600 capitalize">
                        {apt.type?.replace('_', ' ')}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[apt.status]}`}>
                          {STATUS_LABELS[apt.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenView(apt)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(apt)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(apt.id)}
                            className="p-2 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Selected Date Panel */}
      {selectedDate && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">
              {new Date(selectedDate + 'T00:00').toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </h3>
            <Button size="sm" icon={<Plus size={14} />} onClick={() => handleOpenCreate(selectedDate)}>
              Add
            </Button>
          </div>
          {getAppointmentsForDate(new Date(selectedDate)).length === 0 ? (
            <p className="text-slate-500 text-sm">No appointments scheduled</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {getAppointmentsForDate(new Date(selectedDate)).map(apt => (
                <div
                  key={apt.id}
                  onClick={() => handleOpenView(apt)}
                  className="p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-800">
                      {formatTime(apt.start_time)}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[apt.status]}`}>
                      {STATUS_LABELS[apt.status]}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 font-medium">{apt.patient?.full_name}</p>
                  <p className="text-xs text-slate-500">{getDoctorName(apt.doctor)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Delete Confirmation Modal (for list view) */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-danger-100 rounded-full">
                <AlertCircle size={24} className="text-danger-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800">Delete Appointment</h3>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to delete this appointment? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="w-full" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                className="w-full"
                loading={formLoading}
                onClick={() => handleDeleteAppointment(deleteConfirm)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {modalMode === 'create' && 'Book Appointment'}
                {modalMode === 'edit' && 'Edit Appointment'}
                {modalMode === 'view' && 'Appointment Details'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              {modalMode === 'view' && selectedAppointment ? (
                <div className="flex flex-col gap-4">
                  {/* Status Section - Similar to the design */}
                  <div className="flex items-center gap-3 flex-wrap">
                    {/* Main Status Pill - Cancelled or Confirmed */}
                    <div className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 ${selectedAppointment.status === 'cancelled'
                      ? 'bg-red-100 text-red-700 border border-red-200'
                      : selectedAppointment.status === 'confirmed'
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : STATUS_COLORS[selectedAppointment.status]
                      }`}>
                      {selectedAppointment.status === 'cancelled' && <X size={14} />}
                      {selectedAppointment.status === 'confirmed' && <CheckCircle size={14} />}
                      {selectedAppointment.status !== 'cancelled' && selectedAppointment.status !== 'confirmed' && selectedAppointment.status === 'scheduled' && <Clock size={14} />}
                      {STATUS_LABELS[selectedAppointment.status]}
                    </div>

                    {/* Follow Up Pill - Always visible like in the design */}
                    {selectedAppointment.type === 'follow_up' && (
                      <div className="px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 bg-blue-100 text-blue-700 border border-blue-200">
                        <Clock size={14} />
                        Follow Up
                      </div>
                    )}

                    {/* Edit Button */}
                    <button
                      onClick={() => handleOpenEdit(selectedAppointment)}
                      className="ml-auto p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit2 size={18} />
                    </button>
                  </div>

                  {/* Date and Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase mb-1">Date</p>
                      <p className="font-medium text-slate-800">
                        {new Date(selectedAppointment.appointment_date).toLocaleDateString('en-PK', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase mb-1">Time</p>
                      <p className="font-medium text-slate-800">
                        {formatTime(selectedAppointment.start_time)} – {formatTime(selectedAppointment.end_time)}
                      </p>
                    </div>
                  </div>

                  {/* Patient Info */}
                  <div className="p-4 bg-primary-50 rounded-lg">
                    <p className="text-xs text-primary-600 uppercase mb-2 flex items-center gap-2">
                      <User size={14} /> Patient
                    </p>
                    <p className="font-semibold text-slate-800">{selectedAppointment.patient?.full_name}</p>
                    <p className="text-sm text-slate-500">MRN: {selectedAppointment.patient?.mrn}</p>
                  </div>

                  {/* Doctor Info */}
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase mb-2 flex items-center gap-2">
                      <Stethoscope size={14} /> Doctor
                    </p>
                    <p className="font-semibold text-slate-800">{getDoctorName(selectedAppointment.doctor)}</p>
                    <p className="text-sm text-slate-500">{selectedAppointment.doctor?.specialization}</p>
                  </div>

                  {selectedAppointment.notes && (
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-xs text-slate-500 uppercase mb-2">Notes</p>
                      <p className="text-sm text-slate-700">{selectedAppointment.notes}</p>
                    </div>
                  )}

                  {/* Status Actions - Toggle between Confirmed and Cancelled */}
                  <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                    {/* Toggle Button: If cancelled -> show Confirm, If confirmed -> show Cancel */}
                    {selectedAppointment.status === 'cancelled' && (
                      <Button
                        variant="secondary"
                        className="flex-1"
                        icon={<CheckCircle size={16} />}
                        onClick={() => handleToggleStatus(selectedAppointment)}
                      >
                        Mark as Confirmed
                      </Button>
                    )}

                    {selectedAppointment.status === 'confirmed' && (
                      <Button
                        variant="danger"
                        className="flex-1"
                        icon={<X size={16} />}
                        onClick={() => handleToggleStatus(selectedAppointment)}
                      >
                        Mark as Cancelled
                      </Button>
                    )}

                    {/* Other status actions */}
                    {selectedAppointment.status === 'scheduled' && (
                      <>
                        <Button variant="secondary" className="flex-1" icon={<CheckCircle size={16} />} onClick={() => handleConfirmAppointment(selectedAppointment)}>
                          Confirm
                        </Button>
                        <Button variant="danger" className="flex-1" icon={<X size={16} />} onClick={() => handleCancelAppointment(selectedAppointment)}>
                          Cancel
                        </Button>
                      </>
                    )}

                    {selectedAppointment.status === 'in_progress' && (
                      <Button variant="secondary" className="flex-1" onClick={() => handleStatusChange(selectedAppointment, 'completed')}>
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  {/* Patient Select */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Patient <span className="text-danger-500">*</span>
                    </label>
                    <select
                      value={formData.patient_id}
                      onChange={e => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg ${formErrors.patient_id ? 'border-danger-400' : 'border-slate-200'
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
                      Doctor <span className="text-danger-500">*</span>
                    </label>
                    <select
                      value={formData.doctor_id}
                      onChange={e => setFormData(prev => ({ ...prev, doctor_id: e.target.value }))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg ${formErrors.doctor_id ? 'border-danger-400' : 'border-slate-200'
                        }`}
                    >
                      <option value="">Select doctor...</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.full_name || d.specialization}</option>
                      ))}
                    </select>
                    {formErrors.doctor_id && <p className="text-xs text-danger-500 mt-1">{formErrors.doctor_id}</p>}
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Date <span className="text-danger-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.appointment_date}
                      onChange={e => setFormData(prev => ({ ...prev, appointment_date: e.target.value }))}
                      min={today}
                      className={`w-full px-3 py-2 text-sm border rounded-lg ${formErrors.appointment_date ? 'border-danger-400' : 'border-slate-200'
                        }`}
                    />
                    {formErrors.appointment_date && <p className="text-xs text-danger-500 mt-1">{formErrors.appointment_date}</p>}
                  </div>

                  {/* Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Time *</label>
                      <select
                        value={formData.start_time}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          start_time: e.target.value,
                          end_time: calculateEndTime(e.target.value),
                        }))}
                        className={`w-full px-3 py-2 text-sm border rounded-lg ${formErrors.start_time ? 'border-danger-400' : 'border-slate-200'
                          }`}
                      >
                        <option value="">Select...</option>
                        {TIME_SLOTS.map(t => (
                          <option key={t} value={t}>{formatTime(t)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">End Time *</label>
                      <select
                        value={formData.end_time}
                        onChange={e => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                        className={`w-full px-3 py-2 text-sm border rounded-lg ${formErrors.end_time ? 'border-danger-400' : 'border-slate-200'
                          }`}
                      >
                        <option value="">Select...</option>
                        {TIME_SLOTS.filter(t => !formData.start_time || t > formData.start_time).map(t => (
                          <option key={t} value={t}>{formatTime(t)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Type */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Type</label>
                    <select
                      value={formData.type}
                      onChange={e => setFormData(prev => ({ ...prev, type: e.target.value as AppointmentType }))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    >
                      <option value="consultation">Consultation</option>
                      <option value="follow_up">Follow Up</option>
                      <option value="emergency">Emergency</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                      placeholder="Reason for visit, symptoms, etc."
                    />
                  </div>

                  {/* Submit */}
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="ghost" className="w-full" onClick={handleCloseModal}>
                      Cancel
                    </Button>
                    <Button type="submit" className="w-full" loading={formLoading}>
                      {modalMode === 'create' ? 'Book Appointment' : 'Save Changes'}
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