// src/pages/Patient/PatientDashboard.tsx

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    User,
    Calendar,
    Pill,
    LogOut,
    Activity,
    Clock,
    DollarSign,
    Stethoscope,
    MapPin,
    Phone,
    Mail,
    ChevronRight,
    CalendarDays,
    CreditCard,
    TrendingUp,
    UserCheck,
    ClipboardList,
    Menu,
    X,
    PlusCircle,
    FileText,
    Heart,
    Bell,
    Settings,
    HelpCircle,
    Home,
    RefreshCw,
    AlertCircle,
    Loader2,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { getPatientSession, logoutPatient, getPatientProfile } from '../../services/authService';
import { handleApiError } from '../../services/apiErrorHandler';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';

// ==================== TYPES ====================

interface PatientStats {
    appointments: number;
    upcomingAppointments: number;
    prescriptions: number;
    invoices: number;
    unpaidInvoices: number;
    totalSpent: number;
}

interface Appointment {
    id: string;
    appointment_date: string;
    start_time: string;
    end_time: string;
    type: string;
    status: string;
    doctor: {
        id: string;
        specialization: string;
        profile: {
            full_name: string;
        };
    };
}

interface Prescription {
    id: string;
    diagnosis: string;
    medications: any[];
    created_at: string;
    is_dispensed: boolean;
    doctor: {
        profile: {
            full_name: string;
        };
    };
}

export default function PatientDashboard() {
    const navigate = useNavigate();
    const { toasts, addToast, removeToast } = useToast();
    const [patient, setPatient] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState<PatientStats>({
        appointments: 0,
        upcomingAppointments: 0,
        prescriptions: 0,
        invoices: 0,
        unpaidInvoices: 0,
        totalSpent: 0,
    });
    const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
    const [recentPrescriptions, setRecentPrescriptions] = useState<Prescription[]>([]);
    const [showMobileMenu, setShowMobileMenu] = useState(false);

    // ==================== SESSION CHECK ====================

    useEffect(() => {
        const session = getPatientSession();
        if (!session) {
            navigate('/patient-login');
            return;
        }
        setPatient(session);
        fetchAllData(session.patient_id);
    }, [navigate]);

    // ==================== DATA FETCHING WITH ERROR HANDLING ====================

    const fetchAllData = async (patientId: string, showLoading = true) => {
        if (showLoading) {
            setLoading(true);
        } else {
            setRefreshing(true);
        }
        setError(null);

        try {
            // Fetch patient profile
            const profile = await getPatientProfile();
            if (profile) {
                setPatient((prev: any) => ({ ...prev, ...profile }));
            }

            // Fetch appointments count
            const { count: appointmentsCount, error: apptError } = await supabase
                .from('appointments')
                .select('*', { count: 'exact', head: true })
                .eq('patient_id', patientId);

            if (apptError) {
                const handled = handleApiError(apptError, 'fetchAppointmentsCount');
                if (!handled) throw apptError;
            }

            const today = new Date().toISOString().split('T')[0];

            // Fetch upcoming appointments count
            const { count: upcomingCount, error: upcomingError } = await supabase
                .from('appointments')
                .select('*', { count: 'exact', head: true })
                .eq('patient_id', patientId)
                .gte('appointment_date', today)
                .in('status', ['scheduled', 'confirmed']);

            if (upcomingError) {
                const handled = handleApiError(upcomingError, 'fetchUpcomingCount');
                if (!handled) throw upcomingError;
            }

            // Fetch prescriptions count
            const { count: prescriptionsCount, error: rxError } = await supabase
                .from('prescriptions')
                .select('*', { count: 'exact', head: true })
                .eq('patient_id', patientId);

            if (rxError) {
                const handled = handleApiError(rxError, 'fetchPrescriptionsCount');
                if (!handled) throw rxError;
            }

            // Fetch invoices
            const { data: invoicesData, error: invError } = await supabase
                .from('invoices')
                .select('grand_total, paid_amount, payment_status')
                .eq('patient_id', patientId);

            if (invError) {
                const handled = handleApiError(invError, 'fetchInvoices');
                if (!handled) throw invError;
            }

            const totalInvoices = invoicesData?.length || 0;
            const unpaidInvoices = invoicesData?.filter((i: any) => i.payment_status === 'pending' || i.payment_status === 'partial').length || 0;
            const totalSpent = invoicesData?.reduce((sum: number, i: any) => sum + (i.paid_amount || 0), 0) || 0;

            setStats({
                appointments: appointmentsCount || 0,
                upcomingAppointments: upcomingCount || 0,
                prescriptions: prescriptionsCount || 0,
                invoices: totalInvoices,
                unpaidInvoices: unpaidInvoices,
                totalSpent: totalSpent,
            });

            // Fetch upcoming appointments details
            await fetchUpcomingAppointments(patientId);

            // Fetch recent prescriptions
            await fetchRecentPrescriptions(patientId);

        } catch (err: any) {
            console.error('Error fetching patient data:', err);
            const handled = handleApiError(err, 'PatientDashboard');
            if (!handled) {
                setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
                addToast('error', 'Failed to load dashboard data');
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const fetchUpcomingAppointments = async (patientId: string) => {
        try {
            const today = new Date().toISOString().split('T')[0];
            const { data, error } = await supabase
                .from('appointments')
                .select(`
                    *,
                    doctor:doctor_id(
                        id,
                        specialization,
                        profile:profile_id(full_name)
                    )
                `)
                .eq('patient_id', patientId)
                .gte('appointment_date', today)
                .in('status', ['scheduled', 'confirmed'])
                .order('appointment_date', { ascending: true })
                .limit(3);

            if (error) {
                const handled = handleApiError(error, 'fetchUpcomingAppointments');
                if (!handled) throw error;
            }
            setUpcomingAppointments(data || []);
        } catch (err: any) {
            const handled = handleApiError(err, 'fetchUpcomingAppointments');
            if (!handled) {
                console.error('Error fetching upcoming appointments:', err);
            }
        }
    };

    const fetchRecentPrescriptions = async (patientId: string) => {
        try {
            const { data, error } = await supabase
                .from('prescriptions')
                .select(`
                    *,
                    doctor:doctor_id(
                        profile:profile_id(full_name)
                    )
                `)
                .eq('patient_id', patientId)
                .order('created_at', { ascending: false })
                .limit(3);

            if (error) {
                const handled = handleApiError(error, 'fetchRecentPrescriptions');
                if (!handled) throw error;
            }
            setRecentPrescriptions(data || []);
        } catch (err: any) {
            const handled = handleApiError(err, 'fetchRecentPrescriptions');
            if (!handled) {
                console.error('Error fetching recent prescriptions:', err);
            }
        }
    };

    // ==================== HANDLERS ====================

    const handleLogout = () => {
        logoutPatient();
        addToast('success', 'Logged out successfully');
        navigate('/');
    };

    const handleRefresh = () => {
        const session = getPatientSession();
        if (session) {
            fetchAllData(session.patient_id, false);
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const formatTime = (timeStr: string) => {
        if (!timeStr) return 'N/A';
        const [hours, minutes] = timeStr.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    };

    const formatCurrency = (amount: number) => {
        return `PKR ${amount.toLocaleString()}`;
    };

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            scheduled: 'bg-blue-100 text-blue-700',
            confirmed: 'bg-green-100 text-green-700',
            completed: 'bg-slate-100 text-slate-700',
            cancelled: 'bg-red-100 text-red-700',
            no_show: 'bg-slate-200 text-slate-500',
            pending: 'bg-amber-100 text-amber-700',
            partial: 'bg-blue-100 text-blue-700',
            paid: 'bg-green-100 text-green-700',
            dispensed: 'bg-green-100 text-green-700',
        };
        return colors[status] || 'bg-slate-100 text-slate-700';
    };

    const getStatusLabel = (status: string) => {
        const labels: Record<string, string> = {
            scheduled: 'Scheduled',
            confirmed: 'Confirmed',
            completed: 'Completed',
            cancelled: 'Cancelled',
            no_show: 'No Show',
            pending: 'Pending',
            partial: 'Partial',
            paid: 'Paid',
            dispensed: 'Dispensed',
        };
        return labels[status] || status;
    };

    // ==================== LOADING STATE ====================

    if (loading && !refreshing) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-slate-600 font-medium">Loading your dashboard...</p>
                    <p className="text-sm text-slate-400">Please wait while we fetch your data</p>
                </div>
            </div>
        );
    }

    // ==================== ERROR STATE ====================

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-6 p-8">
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
                            onClick={() => navigate('/')}
                        >
                            Go to Home
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    // ==================== RENDER ====================

    return (
        <div className="min-h-screen bg-slate-50">
            <ToastContainer toasts={toasts} onRemove={removeToast} />

            {/* ==================== HEADER ==================== */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo & Brand */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                                <User size={20} className="text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-slate-800">Patient Portal</h1>
                                <p className="text-xs text-slate-500 hidden sm:block">
                                    Welcome back, {patient?.full_name || patient?.name || 'Patient'}
                                </p>
                            </div>
                        </div>

                        {/* Desktop Menu */}
                        <div className="hidden md:flex items-center gap-4">
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
                                onClick={handleRefresh}
                                disabled={refreshing}
                                className="border-slate-200 text-slate-600 hover:bg-slate-50"
                            >
                                Refresh
                            </Button>
                            <button
                                onClick={() => navigate('/patient/appointments')}
                                className="text-sm text-slate-600 hover:text-blue-600 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-blue-50"
                            >
                                <Calendar size={16} />
                                Appointments
                            </button>
                            <button
                                onClick={() => navigate('/patient/prescriptions')}
                                className="text-sm text-slate-600 hover:text-blue-600 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-blue-50"
                            >
                                <Pill size={16} />
                                Prescriptions
                            </button>
                            <button
                                onClick={() => navigate('/patient/billing')}
                                className="text-sm text-slate-600 hover:text-blue-600 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-blue-50"
                            >
                                <CreditCard size={16} />
                                Billing
                            </button>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<LogOut size={16} />}
                                onClick={handleLogout}
                                className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                            >
                                Logout
                            </Button>
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setShowMobileMenu(!showMobileMenu)}
                            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>

                    {/* Mobile Menu */}
                    {showMobileMenu && (
                        <div className="md:hidden py-4 border-t border-slate-100">
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => { navigate('/patient/appointments'); setShowMobileMenu(false); }}
                                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <Calendar size={18} className="text-blue-600" />
                                    My Appointments
                                </button>
                                <button
                                    onClick={() => { navigate('/patient/prescriptions'); setShowMobileMenu(false); }}
                                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <Pill size={18} className="text-blue-600" />
                                    My Prescriptions
                                </button>
                                <button
                                    onClick={() => { navigate('/patient/billing'); setShowMobileMenu(false); }}
                                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <CreditCard size={18} className="text-blue-600" />
                                    My Invoices
                                </button>
                                <button
                                    onClick={() => { navigate('/patient/profile'); setShowMobileMenu(false); }}
                                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <User size={18} className="text-blue-600" />
                                    My Profile
                                </button>
                                <button
                                    onClick={() => { navigate('/patient/medical-history'); setShowMobileMenu(false); }}
                                    className="flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                    <ClipboardList size={18} className="text-blue-600" />
                                    Medical History
                                </button>
                                <div className="border-t border-slate-100 my-2"></div>
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <LogOut size={18} />
                                    Logout
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </header>

            {/* ==================== MAIN CONTENT ==================== */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
                {/* Welcome Banner */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 mb-6 text-white shadow-lg shadow-blue-500/25">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div>
                            <h2 className="text-2xl font-bold">
                                Welcome back, {patient?.full_name?.split(' ')[0] || 'Patient'}! 👋
                            </h2>
                            <p className="text-blue-100 mt-1">
                                Here's a summary of your health records and appointments
                            </p>
                            {patient?.mrn && (
                                <p className="text-blue-200 text-sm mt-2">
                                    MRN: <span className="font-mono font-semibold">{patient.mrn}</span>
                                </p>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-center">
                                <p className="text-2xl font-bold">{stats.upcomingAppointments}</p>
                                <p className="text-xs text-blue-200">Upcoming</p>
                            </div>
                            <Button
                                onClick={() => navigate('/patient/appointments')}
                                className="bg-white text-blue-700 hover:bg-blue-50"
                                icon={<PlusCircle size={16} />}
                            >
                                Book Appointment
                            </Button>
                        </div>
                    </div>
                </div>

                {/* ==================== STATS CARDS ==================== */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {/* Total Appointments - Blue */}
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-blue-500/20 flex items-center justify-center">
                                <Calendar size={22} className="text-blue-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-800">{stats.appointments}</p>
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Total Appointments</p>
                            </div>
                        </div>
                    </Card>

                    {/* Prescriptions - Teal */}
                    <Card className="bg-gradient-to-br from-teal-50 to-teal-100 border-teal-200 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-teal-500/20 flex items-center justify-center">
                                <Pill size={22} className="text-teal-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-800">{stats.prescriptions}</p>
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Prescriptions</p>
                            </div>
                        </div>
                    </Card>

                    {/* Invoices - Purple */}
                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-purple-500/20 flex items-center justify-center">
                                <CreditCard size={22} className="text-purple-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-800">{stats.invoices}</p>
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Invoices</p>
                            </div>
                        </div>
                    </Card>

                    {/* Total Spent - Amber */}
                    <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 hover:shadow-lg transition-shadow">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-amber-500/20 flex items-center justify-center">
                                <DollarSign size={22} className="text-amber-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-slate-800">{formatCurrency(stats.totalSpent)}</p>
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Total Spent</p>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* ==================== UPCOMING APPOINTMENTS & RECENT PRESCRIPTIONS ==================== */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        {/* Upcoming Appointments */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-slate-50 to-slate-100/50">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <CalendarDays size={18} className="text-blue-600" />
                                    Upcoming Appointments
                                </h3>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={<ChevronRight size={14} />}
                                    onClick={() => navigate('/patient/appointments')}
                                    className="text-blue-600 hover:text-blue-700"
                                >
                                    View All
                                </Button>
                            </div>
                            <div className="p-4">
                                {upcomingAppointments.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Calendar size={36} className="mx-auto text-slate-300 mb-2" />
                                        <p className="text-slate-500 text-sm">No upcoming appointments</p>
                                        <Button
                                            size="sm"
                                            className="mt-2"
                                            icon={<PlusCircle size={14} />}
                                            onClick={() => navigate('/patient/appointments')}
                                        >
                                            Book Appointment
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {upcomingAppointments.map((apt) => (
                                            <div key={apt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors border border-slate-100">
                                                <div className="flex items-start gap-3">
                                                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                        <Stethoscope size={18} className="text-blue-600" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-slate-800">{apt.type || 'Consultation'}</p>
                                                        <p className="text-sm text-slate-500">Dr. {apt.doctor?.profile?.full_name || 'Unknown'}</p>
                                                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                                                            <Calendar size={12} />
                                                            {formatDate(apt.appointment_date)}
                                                            <span className="mx-1">•</span>
                                                            <Clock size={12} />
                                                            {formatTime(apt.start_time)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(apt.status)}`}>
                                                    {getStatusLabel(apt.status)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Recent Prescriptions */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-6">
                            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-slate-50 to-slate-100/50">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <Pill size={18} className="text-teal-600" />
                                    Recent Prescriptions
                                </h3>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={<ChevronRight size={14} />}
                                    onClick={() => navigate('/patient/prescriptions')}
                                    className="text-teal-600 hover:text-teal-700"
                                >
                                    View All
                                </Button>
                            </div>
                            <div className="p-4">
                                {recentPrescriptions.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Pill size={36} className="mx-auto text-slate-300 mb-2" />
                                        <p className="text-slate-500 text-sm">No prescriptions found</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {recentPrescriptions.map((rx) => (
                                            <div key={rx.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors border border-slate-100">
                                                <div>
                                                    <p className="font-medium text-slate-800">{rx.diagnosis || 'N/A'}</p>
                                                    <p className="text-sm text-slate-500">Dr. {rx.doctor?.profile?.full_name || 'Unknown'}</p>
                                                    <p className="text-xs text-slate-400">{formatDate(rx.created_at)}</p>
                                                </div>
                                                <div className="text-right">
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(rx.is_dispensed ? 'dispensed' : 'pending')}`}>
                                                        {rx.is_dispensed ? 'Dispensed' : 'Pending'}
                                                    </span>
                                                    <p className="text-xs text-slate-400 mt-1">{rx.medications?.length || 0} medications</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ==================== RIGHT SIDEBAR ==================== */}
                    <div className="space-y-6">
                        {/* Quick Actions */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100/50">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <Activity size={18} className="text-blue-600" />
                                    Quick Actions
                                </h3>
                            </div>
                            <div className="p-4 space-y-2">
                                <button
                                    onClick={() => navigate('/patient/appointments')}
                                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-blue-50 rounded-xl transition-colors"
                                >
                                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                        <Calendar size={16} className="text-blue-600" />
                                    </div>
                                    <span>Book Appointment</span>
                                    <ChevronRight size={16} className="ml-auto text-slate-400" />
                                </button>
                                <button
                                    onClick={() => navigate('/patient/prescriptions')}
                                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-teal-50 rounded-xl transition-colors"
                                >
                                    <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center">
                                        <Pill size={16} className="text-teal-600" />
                                    </div>
                                    <span>View Prescriptions</span>
                                    <ChevronRight size={16} className="ml-auto text-slate-400" />
                                </button>
                                <button
                                    onClick={() => navigate('/patient/billing')}
                                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-purple-50 rounded-xl transition-colors"
                                >
                                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                        <CreditCard size={16} className="text-purple-600" />
                                    </div>
                                    <span>Pay Invoices</span>
                                    <ChevronRight size={16} className="ml-auto text-slate-400" />
                                </button>
                                <button
                                    onClick={() => navigate('/patient/profile')}
                                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                                        <User size={16} className="text-slate-600" />
                                    </div>
                                    <span>Update Profile</span>
                                    <ChevronRight size={16} className="ml-auto text-slate-400" />
                                </button>
                            </div>
                        </div>

                        {/* Patient Info Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100/50">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <UserCheck size={18} className="text-blue-600" />
                                    Patient Information
                                </h3>
                            </div>
                            <div className="p-4 space-y-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/20">
                                        {patient?.full_name?.[0]?.toUpperCase() || 'P'}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-800">{patient?.full_name || 'Patient'}</p>
                                        <p className="text-xs text-slate-500">MRN: {patient?.mrn || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Phone size={14} className="text-slate-400" />
                                        <span>{patient?.phone || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Mail size={14} className="text-slate-400" />
                                        <span className="truncate">{patient?.email || 'N/A'}</span>
                                    </div>
                                </div>
                                {patient?.blood_group && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <span className="text-slate-500">Blood Group:</span>
                                        <span className="font-semibold text-slate-800">{patient.blood_group}</span>
                                    </div>
                                )}
                                {patient?.address && (
                                    <div className="flex items-start gap-2 text-sm">
                                        <MapPin size={14} className="text-slate-400 mt-0.5" />
                                        <span className="text-slate-600">{patient.address}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100/50">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <TrendingUp size={18} className="text-blue-600" />
                                    Quick Stats
                                </h3>
                            </div>
                            <div className="p-4 grid grid-cols-2 gap-3">
                                <div className="text-center p-3 bg-blue-50 rounded-xl">
                                    <p className="text-2xl font-bold text-blue-700">{stats.upcomingAppointments}</p>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">Upcoming</p>
                                </div>
                                <div className="text-center p-3 bg-amber-50 rounded-xl">
                                    <p className="text-2xl font-bold text-amber-700">{stats.unpaidInvoices}</p>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">Unpaid</p>
                                </div>
                                <div className="text-center p-3 bg-teal-50 rounded-xl">
                                    <p className="text-2xl font-bold text-teal-700">{stats.prescriptions}</p>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">Total Rx</p>
                                </div>
                                <div className="text-center p-3 bg-purple-50 rounded-xl">
                                    <p className="text-2xl font-bold text-purple-700">{stats.invoices}</p>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">Invoices</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}