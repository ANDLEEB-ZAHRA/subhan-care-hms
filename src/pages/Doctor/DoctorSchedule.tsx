import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, CheckCircle, XCircle, Eye, RefreshCw } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getAppointments, getDoctorByProfileId, updateAppointmentStatus } from '../../services/hospitalService';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';

function StatusBadge({ status }: { status: string }) {
    const getStatusConfig = (status: string) => {
        const statusMap: Record<string, { variant: string; label: string }> = {
            scheduled: { variant: 'bg-blue-100 text-blue-700', label: 'Scheduled' },
            confirmed: { variant: 'bg-green-100 text-green-700', label: 'Confirmed' },
            completed: { variant: 'bg-primary-100 text-primary-700', label: 'Completed' },
            cancelled: { variant: 'bg-danger-100 text-danger-700', label: 'Cancelled' },
            pending: { variant: 'bg-warning-100 text-warning-700', label: 'Pending' },
            in_progress: { variant: 'bg-purple-100 text-purple-700', label: 'In Progress' },
        };
        return statusMap[status] || statusMap.scheduled;
    };

    const config = getStatusConfig(status);
    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${config.variant}`}>
            {config.label}
        </span>
    );
}

const formatTime = (dateStr: string | undefined) => {
    if (!dateStr) return 'N/A';
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return 'N/A';
        return date.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' });
    } catch {
        return 'N/A';
    }
};

export default function DoctorSchedule() {
    const { toasts, addToast, removeToast } = useToast();
    const { profile } = useAuth();
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [appointments, setAppointments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [updating, setUpdating] = useState<string | null>(null);

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const lastDay = new Date(year, month + 1, 0);
        const daysArray = [];
        for (let i = 1; i <= lastDay.getDate(); i++) {
            daysArray.push(new Date(year, month, i));
        }
        return daysArray;
    };

    const daysInMonth = getDaysInMonth(currentMonth);

    const changeMonth = (delta: number) => {
        const newDate = new Date(currentMonth);
        newDate.setMonth(newDate.getMonth() + delta);
        setCurrentMonth(newDate);
    };

    const formatMonth = (date: Date) => {
        return date.toLocaleDateString('en-PK', { month: 'long', year: 'numeric' });
    };

    const loadAppointments = async () => {
        if (!profile?.id) return;
        try {
            setLoading(true);
            setError(null);
            const doctor = await getDoctorByProfileId(profile.id);
            if (!doctor) {
                setError('Doctor profile not found');
                setLoading(false);
                return;
            }
            const allAppointments = await getAppointments({ doctorId: doctor.id });
            const month = currentMonth.getMonth();
            const year = currentMonth.getFullYear();
            const filtered = allAppointments.filter(apt => {
                if (!apt.appointment_date) return false;
                const date = new Date(apt.appointment_date);
                return date.getMonth() === month && date.getFullYear() === year;
            });
            setAppointments(filtered);
        } catch (err) {
            const msg = getErrorMessage(err, 'Failed to load appointments');
            setError(msg);
            addToast('error', msg);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAppointments();
    }, [profile?.id, currentMonth]);

    const handleStatusUpdate = async (appointmentId: string, newStatus: string) => {
        try {
            setUpdating(appointmentId);
            await updateAppointmentStatus(appointmentId, newStatus);
            setAppointments(prev => prev.map(apt =>
                apt.id === appointmentId ? { ...apt, status: newStatus } : apt
            ));
            addToast('success', `Appointment marked as ${newStatus}`);
        } catch (err) {
            const msg = getErrorMessage(err, 'Failed to update appointment');
            addToast('error', msg);
        } finally {
            setUpdating(null);
        }
    };

    const getAppointmentsForDate = (date: Date) => {
        const dateStr = date.toISOString().split('T')[0];
        return appointments.filter(apt => apt.appointment_date === dateStr);
    };

    return (
        <div className="flex flex-col gap-6">
            <ToastContainer toasts={toasts} onRemove={removeToast} />

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">My Schedule</h1>
                    <p className="text-slate-500 text-sm mt-1">View your appointment schedule</p>
                </div>
                <Button variant="outline" icon={<RefreshCw size={16} />} onClick={loadAppointments} disabled={loading}>
                    Refresh
                </Button>
            </div>

            {error && (
                <Card className="bg-danger-50 border-danger-200 text-danger-700">
                    <p className="text-sm">{error}</p>
                </Card>
            )}

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-semibold text-slate-800">{formatMonth(currentMonth)}</h2>
                            <div className="flex gap-2">
                                <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                                    <ChevronLeft size={18} />
                                </button>
                                <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1">
                            {days.map(day => (
                                <div key={day} className="text-center text-xs font-semibold text-slate-500 py-2">
                                    {day}
                                </div>
                            ))}
                            {Array.from({ length: daysInMonth[0]?.getDay() || 0 }).map((_, i) => (
                                <div key={`empty-${i}`} className="p-2" />
                            ))}
                            {daysInMonth.map(date => {
                                const dayAppointments = getAppointmentsForDate(date);
                                const isToday = date.getDate() === new Date().getDate() &&
                                    date.getMonth() === new Date().getMonth() &&
                                    date.getFullYear() === new Date().getFullYear();
                                const hasAppointments = dayAppointments.length > 0;

                                return (
                                    <div
                                        key={date.toISOString()}
                                        className={`p-2 text-center rounded-lg transition-colors ${isToday ? 'bg-primary-50 border-2 border-primary-300' : ''
                                            } ${hasAppointments ? 'hover:bg-primary-50 cursor-pointer' : 'hover:bg-slate-50'}`}
                                    >
                                        <span className={`text-sm ${isToday ? 'bg-primary-600 text-white w-8 h-8 rounded-full inline-flex items-center justify-center' :
                                                'text-slate-700'
                                            }`}>
                                            {date.getDate()}
                                        </span>
                                        {hasAppointments && (
                                            <div className="mt-1">
                                                <span className="inline-block w-2 h-2 rounded-full bg-primary-500"></span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </div>

                <div>
                    <Card>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                                <Clock size={18} className="text-primary-500" />
                                Today's Schedule
                            </h2>
                            <span className="text-xs text-slate-500">{new Date().toLocaleDateString('en-PK')}</span>
                        </div>
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {getAppointmentsForDate(new Date()).length === 0 ? (
                                    <div className="text-center py-4">
                                        <CalendarIcon size={24} className="mx-auto text-slate-300 mb-2" />
                                        <p className="text-slate-500 text-sm">No appointments today</p>
                                    </div>
                                ) : (
                                    getAppointmentsForDate(new Date()).map((apt) => (
                                        <div key={apt.id} className="p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Clock size={14} className="text-primary-500" />
                                                    <span className="text-sm font-medium text-slate-800">{formatTime(apt.start_time)}</span>
                                                </div>
                                                <StatusBadge status={apt.status || 'scheduled'} />
                                            </div>
                                            <p className="text-sm font-medium text-slate-700 mt-1">{apt.patient?.full_name || 'Unknown Patient'}</p>
                                            <p className="text-xs text-slate-500 capitalize">{apt.type?.replace('_', ' ') || 'General'}</p>
                                            <div className="flex gap-2 mt-2">
                                                {apt.status !== 'completed' && apt.status !== 'cancelled' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusUpdate(apt.id, 'completed')}
                                                            disabled={updating === apt.id}
                                                            className="text-xs bg-primary-100 text-primary-700 hover:bg-primary-200 px-2 py-1 rounded transition-colors disabled:opacity-50"
                                                        >
                                                            <CheckCircle size={12} className="inline mr-1" />
                                                            Done
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusUpdate(apt.id, 'cancelled')}
                                                            disabled={updating === apt.id}
                                                            className="text-xs bg-danger-100 text-danger-700 hover:bg-danger-200 px-2 py-1 rounded transition-colors disabled:opacity-50"
                                                        >
                                                            <XCircle size={12} className="inline mr-1" />
                                                            Cancel
                                                        </button>
                                                    </>
                                                )}
                                                <Link to={`/doctor/appointments/${apt.id}`} className="text-xs text-primary-600 hover:text-primary-700">
                                                    <Eye size={12} className="inline mr-1" />
                                                    View
                                                </Link>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}