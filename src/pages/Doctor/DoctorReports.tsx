import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    Microscope, Search, FileText, Download, Eye,
    Plus, Calendar, User, Loader2, AlertCircle,
    BarChart3, Activity, Printer, X, CheckCircle,
    FlaskRound as Flask, Syringe, Stethoscope, Heart, Brain,
    Clock
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getAppointments, getPrescriptions, getDoctorByProfileId } from '../../services/hospitalService';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';

interface LabTest {
    id: string;
    patientId: string;
    patientName: string;
    testName: string;
    testType: string;
    date: string;
    status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
    result: string | null;
    notes: string | null;
    doctorName: string;
}

interface PatientOption {
    id: string;
    full_name: string | null;
    mrn: string | null;
}

const AVAILABLE_TESTS = [
    { id: 'cbc', name: 'Complete Blood Count (CBC)', icon: Flask, category: 'Hematology' },
    { id: 'lipid', name: 'Lipid Profile', icon: Heart, category: 'Cardiology' },
    { id: 'thyroid', name: 'Thyroid Function Test', icon: Brain, category: 'Endocrinology' },
    { id: 'lft', name: 'Liver Function Test', icon: Stethoscope, category: 'Hepatology' },
    { id: 'rft', name: 'Renal Function Test', icon: Activity, category: 'Nephrology' },
    { id: 'hba1c', name: 'HbA1c', icon: Syringe, category: 'Diabetes' },
    { id: 'vitamin', name: 'Vitamin D Test', icon: Microscope, category: 'Nutrition' },
    { id: 'uric', name: 'Uric Acid Test', icon: Flask, category: 'Rheumatology' },
    { id: 'crp', name: 'C-Reactive Protein', icon: AlertCircle, category: 'Inflammation' },
    { id: 'esr', name: 'ESR Test', icon: Clock, category: 'Hematology' },
];

export default function DoctorReports() {
    const { toasts, addToast, removeToast } = useToast();
    const { profile } = useAuth();
    const [reports, setReports] = useState<LabTest[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showRequestForm, setShowRequestForm] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [selectedTest, setSelectedTest] = useState('');
    const [testNotes, setTestNotes] = useState('');
    const [patients, setPatients] = useState<PatientOption[]>([]);
    const [viewingReport, setViewingReport] = useState<LabTest | null>(null);
    const [stats, setStats] = useState({
        totalAppointments: 0,
        completedAppointments: 0,
        scheduledAppointments: 0,
        prescriptionsIssued: 0,
        totalReports: 0,
        pendingReports: 0,
        completedReports: 0,
    });

    useEffect(() => {
        const loadData = async () => {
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

                // Get appointments
                const appointments = await getAppointments({ doctorId: doctor.id });
                const prescriptions = await getPrescriptions({ doctorId: doctor.id });

                // Get unique patients
                const uniquePatients = new Map<string, PatientOption>();
                appointments.forEach(apt => {
                    if (apt.patient && apt.patient.id && !uniquePatients.has(apt.patient.id)) {
                        uniquePatients.set(apt.patient.id, {
                            id: apt.patient.id,
                            full_name: apt.patient.full_name || 'Unknown',
                            mrn: apt.patient.mrn || null,
                        });
                    }
                });
                setPatients(Array.from(uniquePatients.values()));

                // Create mock reports data from appointments
                const mockReports: LabTest[] = [];
                appointments.forEach((apt, index) => {
                    if (index < appointments.length) {
                        const testIndex = index % AVAILABLE_TESTS.length;
                        const statuses: LabTest['status'][] = ['pending', 'in-progress', 'completed', 'completed', 'completed'];
                        const status = statuses[index % statuses.length];

                        mockReports.push({
                            id: `lab-${Date.now()}-${index}`,
                            patientId: apt.patient?.id || '',
                            patientName: apt.patient?.full_name || 'Unknown',
                            testName: AVAILABLE_TESTS[testIndex].name,
                            testType: AVAILABLE_TESTS[testIndex].id,
                            date: apt.appointment_date || new Date().toISOString().split('T')[0],
                            status: status,
                            result: status === 'completed' ? (index % 2 === 0 ? 'Normal' : 'Abnormal - See notes') : null,
                            notes: status === 'completed' && index % 2 === 1 ? 'Patient needs follow-up' : null,
                            doctorName: profile?.full_name || 'Dr. Unknown',
                        });
                    }
                });

                // Sort by date (newest first)
                mockReports.sort((a, b) => b.date.localeCompare(a.date));
                setReports(mockReports);

                // Calculate stats
                const totalReports = mockReports.length;
                const pendingReports = mockReports.filter(r => r.status === 'pending' || r.status === 'in-progress').length;
                const completedReports = mockReports.filter(r => r.status === 'completed').length;
                const totalAppointments = appointments.length;
                const completedAppointments = appointments.filter(a => a.status === 'completed').length;
                const scheduledAppointments = appointments.filter(a => a.status === 'scheduled' || a.status === 'confirmed').length;
                const prescriptionsIssued = prescriptions.length;

                setStats({
                    totalAppointments,
                    completedAppointments,
                    scheduledAppointments,
                    prescriptionsIssued,
                    totalReports,
                    pendingReports,
                    completedReports,
                });
            } catch (err) {
                const msg = getErrorMessage(err, 'Failed to load reports');
                setError(msg);
                addToast('error', msg);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [profile?.id, addToast]);

    const filteredReports = reports.filter(r =>
        r.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.testName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleRequestLabTest = () => {
        if (!selectedPatient) {
            addToast('error', 'Please select a patient');
            return;
        }
        if (!selectedTest) {
            addToast('error', 'Please select a test');
            return;
        }

        const test = AVAILABLE_TESTS.find(t => t.id === selectedTest);
        const patient = patients.find(p => p.id === selectedPatient);

        const newReport: LabTest = {
            id: `lab-${Date.now()}`,
            patientId: selectedPatient,
            patientName: patient?.full_name || 'Unknown',
            testName: test?.name || selectedTest,
            testType: selectedTest,
            date: new Date().toISOString().split('T')[0],
            status: 'pending',
            result: null,
            notes: testNotes || null,
            doctorName: profile?.full_name || 'Dr. Unknown',
        };

        setReports([newReport, ...reports]);
        setStats(prev => ({
            ...prev,
            totalReports: prev.totalReports + 1,
            pendingReports: prev.pendingReports + 1,
        }));
        setShowRequestForm(false);
        setSelectedPatient('');
        setSelectedTest('');
        setTestNotes('');
        addToast('success', 'Lab test requested successfully!');
    };

    const handleUpdateStatus = (reportId: string, newStatus: LabTest['status']) => {
        setReports(prev => prev.map(r => {
            if (r.id === reportId) {
                const updated = { ...r, status: newStatus };
                if (newStatus === 'completed') {
                    updated.result = 'Normal';
                }
                return updated;
            }
            return r;
        }));
        addToast('success', `Report status updated to ${newStatus}`);
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { className: string; label: string }> = {
            pending: { className: 'bg-amber-100 text-amber-700', label: 'Pending' },
            'in-progress': { className: 'bg-blue-100 text-blue-700', label: 'In Progress' },
            completed: { className: 'bg-secondary-100 text-secondary-700', label: 'Completed' },
            cancelled: { className: 'bg-danger-100 text-danger-700', label: 'Cancelled' },
        };
        const { className, label } = statusMap[status] || statusMap.pending;
        return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${className}`}>{label}</span>;
    };

    const getResultBadge = (result: string | null) => {
        if (!result) return null;
        if (result.toLowerCase().includes('normal')) {
            return <span className="text-xs font-medium text-secondary-600">✅ {result}</span>;
        }
        return <span className="text-xs font-medium text-danger-600">⚠️ {result}</span>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={32} className="text-primary-600 animate-spin" />
                    <p className="text-slate-500 text-sm">Loading reports...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <AlertCircle size={40} className="text-danger-500" />
                <p className="text-slate-700 font-medium">Failed to load reports</p>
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

    const completedPercentage = stats.totalAppointments > 0
        ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100)
        : 0;
    const scheduledPercentage = stats.totalAppointments > 0
        ? Math.round((stats.scheduledAppointments / stats.totalAppointments) * 100)
        : 0;

    return (
        <div className="flex flex-col gap-6">
            <ToastContainer toasts={toasts} onRemove={removeToast} />

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <Microscope size={28} className="text-primary-600" />
                        Lab Reports
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">View and manage patient lab reports</p>
                </div>
                <Button
                    variant="primary"
                    icon={<Plus size={16} />}
                    onClick={() => setShowRequestForm(true)}
                >
                    Request Lab Test
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <Card className="text-center">
                    <p className="text-2xl font-bold text-primary-600">{stats.totalAppointments}</p>
                    <p className="text-sm text-slate-500">Appointments</p>
                </Card>
                <Card className="text-center">
                    <p className="text-2xl font-bold text-secondary-600">{stats.completedAppointments}</p>
                    <p className="text-sm text-slate-500">Completed</p>
                </Card>
                <Card className="text-center">
                    <p className="text-2xl font-bold text-amber-600">{stats.scheduledAppointments}</p>
                    <p className="text-sm text-slate-500">Scheduled</p>
                </Card>
                <Card className="text-center">
                    <p className="text-2xl font-bold text-purple-600">{stats.prescriptionsIssued}</p>
                    <p className="text-sm text-slate-500">Prescriptions</p>
                </Card>
                <Card className="text-center bg-blue-50 border-blue-200">
                    <p className="text-2xl font-bold text-blue-600">{stats.totalReports}</p>
                    <p className="text-sm text-slate-500">Total Reports</p>
                </Card>
                <Card className="text-center bg-amber-50 border-amber-200">
                    <p className="text-2xl font-bold text-amber-600">{stats.pendingReports}</p>
                    <p className="text-sm text-slate-500">Pending</p>
                </Card>
            </div>

            {/* Chart */}
            <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                    <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <BarChart3 size={18} className="text-primary-500" />
                        Appointments by Status
                    </h2>
                    <div className="space-y-4">
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-600">Completed</span>
                                <span className="font-medium text-slate-800">{completedPercentage}%</span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2.5">
                                <div
                                    className="bg-secondary-600 h-2.5 rounded-full transition-all duration-500"
                                    style={{ width: `${completedPercentage}%` }}
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-600">Scheduled</span>
                                <span className="font-medium text-slate-800">{scheduledPercentage}%</span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2.5">
                                <div
                                    className="bg-primary-600 h-2.5 rounded-full transition-all duration-500"
                                    style={{ width: `${scheduledPercentage}%` }}
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-600">Others</span>
                                <span className="font-medium text-slate-800">
                                    {100 - completedPercentage - scheduledPercentage}%
                                </span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2.5">
                                <div
                                    className="bg-amber-600 h-2.5 rounded-full transition-all duration-500"
                                    style={{ width: `${100 - completedPercentage - scheduledPercentage}%` }}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-center gap-6 text-xs">
                        <span className="flex items-center gap-1">
                            <span className="w-3 h-3 bg-secondary-600 rounded-full"></span> Completed
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-3 h-3 bg-primary-600 rounded-full"></span> Scheduled
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-3 h-3 bg-amber-600 rounded-full"></span> Others
                        </span>
                    </div>
                </Card>

                <Card>
                    <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <Activity size={18} className="text-primary-500" />
                        Quick Actions
                    </h2>
                    <div className="space-y-3">
                        <Button
                            variant="primary"
                            fullWidth
                            icon={<Plus size={16} />}
                            onClick={() => setShowRequestForm(true)}
                        >
                            Request Lab Test
                        </Button>
                        <Button variant="outline" fullWidth icon={<Printer size={16} />}>
                            Print Report
                        </Button>
                        <Button variant="outline" fullWidth icon={<Download size={16} />}>
                            Export Data
                        </Button>
                    </div>
                    <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                        <p className="text-xs text-slate-500">Total reports: {reports.length}</p>
                        <p className="text-xs text-slate-500">Patients: {patients.length}</p>
                        <p className="text-xs text-slate-500">Pending: {stats.pendingReports}</p>
                    </div>
                </Card>
            </div>

            {/* Search */}
            <Card>
                <div className="relative">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search reports by patient name, test or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    />
                </div>
            </Card>

            {/* Reports List */}
            {filteredReports.length === 0 ? (
                <Card className="text-center py-12">
                    <Microscope size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">No lab reports found</p>
                    <p className="text-slate-400 text-sm mt-1">Request a lab test to get started</p>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {filteredReports.map((report) => (
                        <Card key={report.id} className="hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                                        <Microscope size={20} className="text-amber-600" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-800">{report.patientName}</p>
                                        <p className="text-sm text-slate-500">{report.testName}</p>
                                        <p className="text-xs text-slate-400">ID: {report.id.slice(0, 12)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 flex-wrap">
                                    <span className="text-sm text-slate-500 flex items-center gap-1">
                                        <Calendar size={14} /> {report.date}
                                    </span>
                                    {getStatusBadge(report.status)}
                                    {getResultBadge(report.result)}
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => setViewingReport(report)}
                                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                            title="View details"
                                        >
                                            <Eye size={16} />
                                        </button>
                                        <button
                                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                            title="Download"
                                        >
                                            <Download size={16} />
                                        </button>
                                        {report.status === 'pending' && (
                                            <button
                                                onClick={() => handleUpdateStatus(report.id, 'in-progress')}
                                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                title="Start processing"
                                            >
                                                <Clock size={16} />
                                            </button>
                                        )}
                                        {report.status === 'in-progress' && (
                                            <button
                                                onClick={() => handleUpdateStatus(report.id, 'completed')}
                                                className="p-2 text-slate-400 hover:text-secondary-600 hover:bg-secondary-50 rounded-lg transition-colors"
                                                title="Mark completed"
                                            >
                                                <CheckCircle size={16} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* View Report Modal */}
            {viewingReport && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setViewingReport(null)} />
                    <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
                            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                <FileText size={20} className="text-primary-600" />
                                Lab Report Details
                            </h2>
                            <button
                                onClick={() => setViewingReport(null)}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {/* Patient Info */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Patient</p>
                                    <p className="font-semibold text-slate-800">{viewingReport.patientName}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Test</p>
                                    <p className="font-semibold text-slate-800">{viewingReport.testName}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Date</p>
                                    <p className="font-semibold text-slate-800">{viewingReport.date}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Status</p>
                                    {getStatusBadge(viewingReport.status)}
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Requested By</p>
                                    <p className="font-semibold text-slate-800">{viewingReport.doctorName}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-lg">
                                    <p className="text-xs text-slate-500">Report ID</p>
                                    <p className="font-mono text-sm text-slate-600">{viewingReport.id}</p>
                                </div>
                            </div>

                            {/* Result */}
                            {viewingReport.result && (
                                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                    <p className="text-sm font-medium text-slate-700 mb-1">Result</p>
                                    <p className={`text-sm ${viewingReport.result.toLowerCase().includes('normal') ? 'text-secondary-600' : 'text-danger-600'}`}>
                                        {viewingReport.result}
                                    </p>
                                </div>
                            )}

                            {/* Notes */}
                            {viewingReport.notes && (
                                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                    <p className="text-sm font-medium text-slate-700 mb-1">Notes</p>
                                    <p className="text-sm text-slate-600">{viewingReport.notes}</p>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3 pt-2 border-t border-slate-100">
                                <Button variant="ghost" fullWidth onClick={() => setViewingReport(null)}>
                                    Close
                                </Button>
                                {viewingReport.status === 'pending' && (
                                    <Button
                                        fullWidth
                                        onClick={() => {
                                            handleUpdateStatus(viewingReport.id, 'in-progress');
                                            setViewingReport(null);
                                        }}
                                    >
                                        Start Processing
                                    </Button>
                                )}
                                {viewingReport.status === 'in-progress' && (
                                    <Button
                                        fullWidth
                                        variant="primary"
                                        onClick={() => {
                                            handleUpdateStatus(viewingReport.id, 'completed');
                                            setViewingReport(null);
                                        }}
                                    >
                                        Mark Completed
                                    </Button>
                                )}
                                <Button variant="outline" icon={<Download size={16} />}>
                                    Download Report
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Request Lab Test Modal */}
            {showRequestForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowRequestForm(false)} />
                    <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
                            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                                <Plus size={20} className="text-primary-600" />
                                Request Lab Test
                            </h2>
                            <button
                                onClick={() => setShowRequestForm(false)}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="text-sm font-medium text-slate-700">Select Patient <span className="text-danger-500">*</span></label>
                                <select
                                    value={selectedPatient}
                                    onChange={(e) => setSelectedPatient(e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                >
                                    <option value="">Select a patient...</option>
                                    {patients.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.full_name} {p.mrn ? `(${p.mrn})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-slate-700">Select Test <span className="text-danger-500">*</span></label>
                                <select
                                    value={selectedTest}
                                    onChange={(e) => setSelectedTest(e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                >
                                    <option value="">Select a test...</option>
                                    {AVAILABLE_TESTS.map((test) => (
                                        <option key={test.id} value={test.id}>
                                            {test.name} ({test.category})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-slate-700">Notes</label>
                                <textarea
                                    placeholder="Add any notes about this test..."
                                    value={testNotes}
                                    onChange={(e) => setTestNotes(e.target.value)}
                                    rows={3}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 resize-none"
                                />
                            </div>

                            <div className="flex gap-3 pt-2 border-t border-slate-100">
                                <Button variant="ghost" fullWidth onClick={() => setShowRequestForm(false)}>
                                    Cancel
                                </Button>
                                <Button fullWidth onClick={handleRequestLabTest}>
                                    Request Test
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}