import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Save } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';

export default function DoctorAppointmentNew() {
    const [formData, setFormData] = useState({
        patientId: '',
        date: '',
        time: '',
        type: 'checkup',
        notes: '',
    });

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">New Appointment</h1>
                    <p className="text-slate-500 text-sm mt-1">Schedule a new appointment</p>
                </div>
                <div className="flex gap-2">
                    <Link to="/doctor/appointments">
                        <Button variant="outline">Cancel</Button>
                    </Link>
                    <Button variant="primary" icon={<Save size={16} />}>Save Appointment</Button>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                            <User size={18} className="text-primary-500" />
                            Appointment Details
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-medium text-slate-700">Patient</label>
                                <select
                                    value={formData.patientId}
                                    onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                >
                                    <option value="">Select patient...</option>
                                    <option value="1">Ahmed Khan</option>
                                    <option value="2">Sara Ali</option>
                                    <option value="3">Muhammad Usman</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-700">Appointment Type</label>
                                <select
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                >
                                    <option value="checkup">Checkup</option>
                                    <option value="followup">Follow-up</option>
                                    <option value="consultation">Consultation</option>
                                    <option value="emergency">Emergency</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-700">Date</label>
                                <input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-700">Time</label>
                                <input
                                    type="time"
                                    value={formData.time}
                                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="text-sm font-medium text-slate-700">Notes</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    rows={3}
                                    className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 resize-none"
                                    placeholder="Add any notes about this appointment..."
                                />
                            </div>
                        </div>
                    </Card>
                </div>

                <div>
                    <Card className="sticky top-6">
                        <h2 className="font-semibold text-slate-800 mb-4">Summary</h2>
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Patient</span>
                                <span className="font-medium text-slate-700">
                                    {formData.patientId ? 'Selected' : 'Not selected'}
                                </span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Date</span>
                                <span className="font-medium text-slate-700">{formData.date || 'Not set'}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Time</span>
                                <span className="font-medium text-slate-700">{formData.time || 'Not set'}</span>
                            </div>
                            <div className="pt-3 border-t border-slate-200">
                                <Button variant="primary" fullWidth icon={<Save size={16} />}>
                                    Save Appointment
                                </Button>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}