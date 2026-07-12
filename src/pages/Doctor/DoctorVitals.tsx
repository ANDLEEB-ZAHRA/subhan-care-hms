import { useState } from 'react';
import { Activity, Search, Plus, Heart, Thermometer, Weight, Ruler } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';

export default function DoctorVitals() {
    const [searchTerm, setSearchTerm] = useState('');

    const vitals = [
        { patient: 'Ahmed Khan', date: '2026-07-10', bp: '120/80', heartRate: 72, temp: '98.6', weight: '72kg', height: '5\'10"' },
        { patient: 'Sara Ali', date: '2026-07-08', bp: '118/76', heartRate: 68, temp: '98.4', weight: '65kg', height: '5\'6"' },
    ];

    const filteredVitals = vitals.filter(v =>
        v.patient.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Patient Vitals</h1>
                    <p className="text-slate-500 text-sm mt-1">Record and track patient vital signs</p>
                </div>
                <Button variant="primary" icon={<Plus size={16} />}>
                    Record Vitals
                </Button>
            </div>

            <Card>
                <div className="relative">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by patient name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    />
                </div>
            </Card>

            <div className="grid grid-cols-1 gap-4">
                {filteredVitals.map((v, index) => (
                    <Card key={index} className="hover:shadow-md transition-shadow">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                                    <Activity size={20} className="text-primary-600" />
                                </div>
                                <div>
                                    <p className="font-semibold text-slate-800">{v.patient}</p>
                                    <p className="text-sm text-slate-500">{v.date}</p>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-4">
                                <span className="flex items-center gap-1 text-sm"><Heart size={14} className="text-danger-500" /> {v.bp}</span>
                                <span className="flex items-center gap-1 text-sm"><Activity size={14} className="text-primary-500" /> {v.heartRate} bpm</span>
                                <span className="flex items-center gap-1 text-sm"><Thermometer size={14} className="text-amber-500" /> {v.temp}°F</span>
                                <span className="flex items-center gap-1 text-sm"><Weight size={14} className="text-secondary-500" /> {v.weight}</span>
                                <span className="flex items-center gap-1 text-sm"><Ruler size={14} className="text-purple-500" /> {v.height}</span>
                            </div>
                            <Button variant="outline" size="sm">Edit</Button>
                        </div>
                    </Card>
                ))}
            </div>

            {filteredVitals.length === 0 && (
                <Card className="text-center py-12">
                    <Activity size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">No vitals records found</p>
                </Card>
            )}
        </div>
    );
}