import { useState } from 'react';
import { Pill, Search, Plus, Edit, Trash2 } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';

export default function DoctorMedications() {
    const [searchTerm, setSearchTerm] = useState('');

    const medications = [
        { id: 'MED-001', name: 'Amoxicillin', dosage: '500mg', frequency: 'Three times daily', stock: 150, status: 'available' },
        { id: 'MED-002', name: 'Paracetamol', dosage: '500mg', frequency: 'Twice daily', stock: 80, status: 'available' },
        { id: 'MED-003', name: 'Metformin', dosage: '1000mg', frequency: 'Once daily', stock: 25, status: 'low' },
    ];

    const filteredMedications = medications.filter(m =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Medications</h1>
                    <p className="text-slate-500 text-sm mt-1">Manage patient medications</p>
                </div>
                <Button variant="primary" icon={<Plus size={16} />}>
                    Add Medication
                </Button>
            </div>

            <Card>
                <div className="relative">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search medications..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    />
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMedications.map((med) => (
                    <Card key={med.id} className="hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                                    <Pill size={20} className="text-primary-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-800">{med.name}</h3>
                                    <p className="text-sm text-slate-500">{med.dosage} • {med.frequency}</p>
                                    <p className="text-xs text-slate-400">{med.id}</p>
                                </div>
                            </div>
                            <div className="flex gap-1">
                                <button className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                                    <Edit size={16} className="text-slate-500" />
                                </button>
                                <button className="p-1 hover:bg-danger-50 rounded-lg transition-colors">
                                    <Trash2 size={16} className="text-danger-500" />
                                </button>
                            </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-sm text-slate-500">Stock: <strong className="text-slate-700">{med.stock}</strong></span>
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${med.status === 'available' ? 'bg-secondary-100 text-secondary-700' : 'bg-amber-100 text-amber-700'
                                }`}>
                                {med.status}
                            </span>
                        </div>
                    </Card>
                ))}
            </div>

            {filteredMedications.length === 0 && (
                <Card className="text-center py-12">
                    <Pill size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">No medications found</p>
                </Card>
            )}
        </div>
    );
}