import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, Clock, User, Eye, Filter, Loader2, AlertCircle } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getAppointments, getDoctorByProfileId } from '../../services/hospitalService';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';

function StatusBadge({ status }: { status: string }) {
    const statusMap: Record<string, { className: string; label: string }> = {
        scheduled: { className: 'bg-blue-100 text-blue-700', label: 'Scheduled' },
        confirmed: { className: 'bg-green-100 text-green-700', label: 'Confirmed' },
        completed: { className: 'bg-primary-100 text-primary-700', label: 'Completed' },
        cancelled: { className: 'bg-danger-100 text-danger-700', label: 'Cancelled' },
        in_progress: { className: 'bg-purple-100 text-purple-700', label: 'In Progress' },
    };
    const { className, label } = statusMap[status] || statusMap.scheduled;
    return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${className}`}>{label}</span>;
}

export default function DoctorAppointments() {
    const { toasts, addToast, removeToast } = useToast();
    const { profile } = useAuth();
    const [appointments, setAppointments] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState<string>('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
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

                const data = await getAppointments({ doctorId: doctor.id });
                setAppointments(data || []);
            } catch (err) {
                const msg = getErrorMessage(err, 'Failed to load appointments');
                setError(msg);
                addToast('error', msg);
            } finally {
                setLoading(false);
            }
        };

        loadAppointments();
    }, [profile?.id, addToast]);

    const filteredAppointments = appointments.filter(a => {
        const matchesSearch =
            a.patient?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.type?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filter === 'all' || a.status === filter;
        return matchesSearch && matchesFilter;
    });

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        try {
            return new Date(dateStr).toLocaleDateString('en-PK', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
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

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={32} className="text-primary-600 animate-spin" />
                    <p className="text-slate-500 text-sm">Loading appointments...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <AlertCircle size={40} className="text-danger-500" />
                <p className="text-slate-700 font-medium">Failed to load appointments</p>
                <p className="text-slate-500 text-sm">{error}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                    Refresh Page
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <ToastContainer toasts={toasts} onRemove={removeToast} />

            <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">My Appointments</h1>
                    <p className="text-slate-500 text-sm mt-1">View all your appointments ({appointments.length})</p>
                </div>
                <Link to="/doctor/schedule">
                    <Button variant="outline" icon={<Calendar size={16} />}>
                        View Schedule
                    </Button>
                </Link>
            </div>

            <Card>
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search appointments by patient, ID or type..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                        />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                        {['all', 'scheduled', 'confirmed', 'completed', 'cancelled'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${filter === f
                                        ? 'bg-primary-600 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>
            </Card>

            {filteredAppointments.length === 0 ? (
                <Card className="text-center py-12">
                    <Calendar size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">No appointments found</p>
                    <p className="text-slate-400 text-sm mt-1">Try adjusting your search or filter</p>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {filteredAppointments.map((apt) => (
                        <Card key={apt.id} className="hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                                        <User size={18} className="text-primary-600" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-800">
                                            {apt.patient?.full_name || 'Unknown Patient'}
                                        </p>
                                        <p className="text-sm text-slate-500 capitalize">
                                            {apt.type?.replace('_', ' ') || 'General'}
                                        </p>
                                        <p className="text-xs text-slate-400">{apt.id?.slice(0, 8)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 flex-wrap">
                                    <span className="text-sm text-slate-500 flex items-center gap-1">
                                        <Calendar size={14} /> {formatDate(apt.appointment_date)}
                                    </span>
                                    <span className="text-sm text-slate-500 flex items-center gap-1">
                                        <Clock size={14} /> {formatTime(apt.start_time)}
                                    </span>
                                    <StatusBadge status={apt.status || 'scheduled'} />
                                    <Link to={`/doctor/appointments/${apt.id}`}>
                                        <Button variant="outline" size="sm" icon={<Eye size={14} />}>
                                            View
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}