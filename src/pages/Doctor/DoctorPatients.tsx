import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, User, Phone, Mail, Calendar, ChevronRight, Filter, Loader2, AlertCircle, FileText, Microscope } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getDoctorByProfileId, getAppointments, getPrescriptions } from '../../services/hospitalService';
import ToastContainer from '../../components/Toast';
import { getErrorMessage } from '../../utils';

export default function DoctorPatients() {
    const { toasts, addToast, removeToast } = useToast();
    const { profile } = useAuth();
    const [patients, setPatients] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadPatients = async () => {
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

                // Get all appointments for this doctor
                const appointments = await getAppointments({ doctorId: doctor.id });

                // Get unique patients from appointments
                const uniquePatients = new Map();
                for (const apt of appointments) {
                    if (apt.patient && apt.patient.id && !uniquePatients.has(apt.patient.id)) {
                        // Get prescriptions for this patient
                        let prescriptions = [];
                        try {
                            const rx = await getPrescriptions({
                                patientId: apt.patient.id,
                                doctorId: doctor.id
                            });
                            prescriptions = rx || [];
                        } catch {
                            prescriptions = [];
                        }

                        uniquePatients.set(apt.patient.id, {
                            ...apt.patient,
                            lastVisit: apt.appointment_date ? new Date(apt.appointment_date).toLocaleDateString('en-PK') : 'N/A',
                            prescriptionsCount: prescriptions.length,
                            lastAppointment: apt,
                        });
                    }
                }

                setPatients(Array.from(uniquePatients.values()));
            } catch (err) {
                const msg = getErrorMessage(err, 'Failed to load patients');
                setError(msg);
                addToast('error', msg);
            } finally {
                setLoading(false);
            }
        };

        loadPatients();
    }, [profile?.id, addToast]);

    const filteredPatients = patients.filter(p =>
        p.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.phone?.includes(searchTerm)
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 size={32} className="text-primary-600 animate-spin" />
                    <p className="text-slate-500 text-sm">Loading your patients...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <AlertCircle size={40} className="text-danger-500" />
                <p className="text-slate-700 font-medium">Failed to load patients</p>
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

            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">My Patients</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        View and manage your patients ({patients.length} patients)
                    </p>
                </div>
            </div>

            <Card>
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search patients by name, email or phone..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                        />
                    </div>
                    <Button variant="outline" icon={<Filter size={16} />}>
                        Filter
                    </Button>
                </div>
            </Card>

            {filteredPatients.length === 0 ? (
                <Card className="text-center py-12">
                    <User size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">No patients assigned to you</p>
                    <p className="text-slate-400 text-sm mt-1">Patients will appear here when they book appointments with you</p>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPatients.map((patient) => (
                        <Card key={patient.id} className="hover:shadow-md transition-shadow">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center shrink-0">
                                    <span className="text-primary-700 text-lg font-bold">
                                        {patient.full_name?.[0] || 'P'}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h3 className="font-semibold text-slate-800">{patient.full_name || 'Unknown'}</h3>
                                            <p className="text-sm text-slate-500">{patient.mrn || 'N/A'}</p>
                                        </div>
                                        <Link to={`/doctor/patients/${patient.id}`}>
                                            <button className="text-primary-600 hover:text-primary-700">
                                                <ChevronRight size={18} />
                                            </button>
                                        </Link>
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                                        {patient.phone && (
                                            <span className="flex items-center gap-1"><Phone size={12} /> {patient.phone}</span>
                                        )}
                                        {patient.email && (
                                            <span className="flex items-center gap-1"><Mail size={12} /> {patient.email}</span>
                                        )}
                                        <span className="flex items-center gap-1"><Calendar size={12} /> Last: {patient.lastVisit || 'N/A'}</span>
                                        <span className="flex items-center gap-1"><FileText size={12} /> {patient.prescriptionsCount} prescriptions</span>
                                    </div>
                                    <div className="mt-2 flex gap-2 flex-wrap">
                                        <Link to={`/doctor/prescriptions/new?patientId=${patient.id}`}>
                                            <Button variant="outline" size="sm" icon={<FileText size={14} />}>Prescribe</Button>
                                        </Link>
                                        <Link to={`/doctor/reports/request?patientId=${patient.id}`}>
                                            <Button variant="outline" size="sm" icon={<Microscope size={14} />}>Lab Test</Button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}