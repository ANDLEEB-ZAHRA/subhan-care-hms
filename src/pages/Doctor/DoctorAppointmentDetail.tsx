import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Clock, Phone, Mail, MapPin, Edit, Trash2, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getAppointment, updateAppointmentStatus } from '../../services/hospitalService';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';

export default function DoctorAppointmentDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();
    const { profile } = useAuth();
    const [appointment, setAppointment] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadAppointment = async () => {
            if (!id) return;
            try {
                setLoading(true);
                setError(null);
                const data = await getAppointment(id);
                if (!data) {
                    setError('Appointment not found');
                    setLoading(false);
                    return;
                }
                setAppointment(data);
            } catch (err) {
                const msg = getErrorMessage(err, 'Failed to load appointment');
                setError(msg);
                addToast('error', msg);
            } finally {
                setLoading(false);
            }
        };

        loadAppointment();
    }, [id, addToast]);

    const handleStatusUpdate = async (newStatus: string) => {
        if (!id) return;
        setUpdating(true);
        try {
            await updateAppointmentStatus(id, newStatus);
            setAppointment((prev: any) => ({ ...prev, status: newStatus }));
            addToast('success', `Appointment marked as ${newStatus}`);
        } catch (err) {
            const msg = getErrorMessage(err, 'Failed to update appointment');
            addToast('error', msg);
        } finally {
            setUpdating(false);
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        try {
            return new Date(dateStr).toLocaleDateString('en-PK', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch {
            return 'N/A';
        }
    };

    const formatTime = (timeStr: string) => {
        if (!timeStr) return 'N/A';
        try {
            return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-PK', {
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'N/A';
        }
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string; label: string }> = {
            scheduled: { className: 'bg-blue-100 text-blue-700', label: 'Scheduled' },
            confirmed: { className: 'bg-green-100 text-green-700', label: 'Confirmed' },
            completed: { className: 'bg-primary-100 text-primary-700', label: 'Completed' },
            cancelled: { className: 'bg-danger-100 text-danger-700', label: 'Cancelled' },
            in_progress: { className: 'bg-purple-100 text-purple-700', label: 'In Progress' },
        };
        const { className, label } = statusMap[status] || statusMap.scheduled;
        return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${className}`}>{label}</span>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={32} className="text-primary-600 animate-spin" />
                    <p className="text-slate-500 text-sm">Loading appointment...</p>
                </div>
            </div>
        );
    }

    if (error || !appointment) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <AlertCircle size={40} className="text-danger-500" />
                <p className="text-slate-700 font-medium">Failed to load appointment</p>
                <p className="text-slate-500 text-sm">{error || 'Appointment not found'}</p>
                <Link to="/doctor/appointments">
                    <Button variant="outline">Back to Appointments</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <ToastContainer toasts={toasts} onRemove={removeToast} />

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                    <Link to="/doctor/appointments" className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Appointment Details</h1>
                        <p className="text-slate-500 text-sm mt-1">View appointment #{appointment.id?.slice(0, 8) || 'N/A'}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                        <>
                            <Button
                                variant="outline"
                                icon={<CheckCircle size={16} />}
                                onClick={() => handleStatusUpdate('completed')}
                                loading={updating}
                            >
                                Complete
                            </Button>
                            <Button
                                variant="danger"
                                icon={<XCircle size={16} />}
                                onClick={() => handleStatusUpdate('cancelled')}
                                loading={updating}
                            >
                                Cancel
                            </Button>
                        </>
                    )}
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Patient Information */}
                    <Card>
                        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                            <User size={18} className="text-primary-500" />
                            Patient Information
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-500">Patient Name</p>
                                <p className="font-medium text-slate-800">{appointment.patient?.full_name || 'Unknown'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">MRN</p>
                                <p className="font-medium text-slate-800">{appointment.patient?.mrn || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Phone</p>
                                <p className="font-medium text-slate-800 flex items-center gap-1">
                                    <Phone size={14} className="text-slate-400" />
                                    {appointment.patient?.phone || 'N/A'}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Email</p>
                                <p className="font-medium text-slate-800 flex items-center gap-1">
                                    <Mail size={14} className="text-slate-400" />
                                    {appointment.patient?.email || 'N/A'}
                                </p>
                            </div>
                        </div>
                    </Card>

                    {/* Appointment Details */}
                    <Card>
                        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                            <Calendar size={18} className="text-primary-500" />
                            Appointment Details
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-500">Date</p>
                                <p className="font-medium text-slate-800">{formatDate(appointment.appointment_date)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Time</p>
                                <p className="font-medium text-slate-800">{formatTime(appointment.start_time)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Type</p>
                                <p className="font-medium text-slate-800 capitalize">{appointment.type?.replace('_', ' ') || 'General'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500">Status</p>
                                {getStatusBadge(appointment.status || 'scheduled')}
                            </div>
                            <div className="md:col-span-2">
                                <p className="text-sm text-slate-500">Notes</p>
                                <p className="text-sm text-slate-600 mt-1 bg-slate-50 p-3 rounded-lg">
                                    {appointment.notes || 'No notes available'}
                                </p>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Actions Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <h2 className="font-semibold text-slate-800 mb-4">Actions</h2>
                        <div className="space-y-3">
                            {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                                <>
                                    <Button
                                        variant="primary"
                                        fullWidth
                                        onClick={() => handleStatusUpdate('in_progress')}
                                        loading={updating}
                                    >
                                        Start Appointment
                                    </Button>
                                    <Button
                                        variant="outline"
                                        fullWidth
                                        onClick={() => handleStatusUpdate('completed')}
                                        loading={updating}
                                    >
                                        Mark as Completed
                                    </Button>
                                    <Button
                                        variant="outline"
                                        fullWidth
                                    >
                                        Reschedule
                                    </Button>
                                </>
                            )}
                            {appointment.status === 'completed' && (
                                <Button variant="outline" fullWidth disabled>
                                    Already Completed
                                </Button>
                            )}
                            {appointment.status === 'cancelled' && (
                                <Button variant="outline" fullWidth disabled>
                                    Cancelled
                                </Button>
                            )}
                        </div>
                    </Card>

                    <Card>
                        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
                        <div className="space-y-2">
                            <Link to={`/doctor/patients/${appointment.patient?.id}`}>
                                <Button variant="outline" fullWidth size="sm">View Patient History</Button>
                            </Link>
                            <Link to={`/doctor/prescriptions/new?patientId=${appointment.patient?.id}`}>
                                <Button variant="outline" fullWidth size="sm">Create Prescription</Button>
                            </Link>
                            <Link to={`/doctor/reports/request?patientId=${appointment.patient?.id}`}>
                                <Button variant="outline" fullWidth size="sm">Request Lab Test</Button>
                            </Link>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}