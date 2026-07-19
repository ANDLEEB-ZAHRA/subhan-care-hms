// src/pages/dashboard/StaffPage.tsx

import { useState, useEffect, useMemo } from 'react';
import {
  UserCog,
  Search,
  Edit2,
  Eye,
  X,
  Loader2,
  RefreshCw,
  Filter,
  Users,
  Stethoscope,
  Clipboard,
  Pill,
  Receipt,
  CheckCircle,
  XCircle,
  Calendar,
  ShieldCheck,
  Plus,
  UserPlus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../services/supabase';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { ROLE_LABELS } from '../../constants';
import { handleApiError } from '../../services/apiErrorHandler';
import type { UserRole } from '../../types';

// ---- Types -----------------------------------------------------------------

interface StaffMember {
  id: string;
  full_name: string | null;
  role: UserRole;
  staff_id: string | null;
  email_verified: boolean | null;
  created_at: string;
  updated_at?: string;
  email?: string | null;
}

type RoleFilter = 'all' | UserRole;

// ---- Role styling maps -----------------------------------------------------

const ROLE_AVATAR: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-700',
  doctor: 'bg-blue-100 text-blue-700',
  receptionist: 'bg-teal-100 text-teal-700',
  pharmacist: 'bg-orange-100 text-orange-700',
  billing_staff: 'bg-green-100 text-green-700',
};

const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-purple-50 text-purple-700 border-purple-200',
  doctor: 'bg-blue-50 text-blue-700 border-blue-200',
  receptionist: 'bg-teal-50 text-teal-700 border-teal-200',
  pharmacist: 'bg-orange-50 text-orange-700 border-orange-200',
  billing_staff: 'bg-green-50 text-green-700 border-green-200',
};

const ROLE_DOT: Record<UserRole, string> = {
  admin: 'bg-purple-500',
  doctor: 'bg-blue-500',
  receptionist: 'bg-teal-500',
  pharmacist: 'bg-orange-500',
  billing_staff: 'bg-green-500',
};

const ROLE_ICON: Record<UserRole, any> = {
  admin: ShieldCheck,
  doctor: Stethoscope,
  receptionist: Clipboard,
  pharmacist: Pill,
  billing_staff: Receipt,
};

const ROLE_OPTIONS: UserRole[] = [
  'admin',
  'doctor',
  'receptionist',
  'pharmacist',
  'billing_staff',
];

// ---- Helpers ---------------------------------------------------------------

const getInitials = (name: string | null): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const generateStaffId = (role: UserRole): string => {
  const prefix = role === 'admin' ? 'ADM' :
    role === 'doctor' ? 'DOC' :
      role === 'receptionist' ? 'RCP' :
        role === 'pharmacist' ? 'PHR' : 'BLG';

  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `SC-${prefix}-${randomNum}`;
};

// Generate a UUID (for profile id)
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// ---- Component -------------------------------------------------------------

export default function StaffPage() {
  const { toasts, addToast, removeToast } = useToast();

  // Data state
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addRole, setAddRole] = useState<UserRole>('receptionist');
  const [addStaffId, setAddStaffId] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [adding, setAdding] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('receptionist');
  const [saving, setSaving] = useState(false);

  // View modal state
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingStaff, setViewingStaff] = useState<StaffMember | null>(null);

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingStaff, setDeletingStaff] = useState<StaffMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ---- Fetch staff with error handling ------------------------------------

  const fetchStaff = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('id, full_name, role, staff_id, email_verified, created_at, updated_at, email')
        .order('created_at', { ascending: false });

      if (fetchError) {
        const handled = handleApiError(fetchError, 'fetchStaff');
        if (!handled) {
          setError(fetchError.message);
          addToast('error', 'Failed to load staff: ' + fetchError.message);
        }
        setLoading(false);
        setRefreshing(false);
        return;
      }

      let staffList = (data as StaffMember[]) || [];

      // Auto-generate staff_id for those without
      for (const member of staffList) {
        if (!member.staff_id) {
          try {
            const newStaffId = generateStaffId(member.role);
            const { error: updateError } = await supabase
              .from('profiles')
              .update({ staff_id: newStaffId })
              .eq('id', member.id);

            if (updateError) {
              const handled = handleApiError(updateError, 'updateStaffId');
              if (!handled) {
                console.warn('Failed to update staff ID:', updateError);
              }
            } else {
              member.staff_id = newStaffId;
            }
          } catch (err) {
            console.warn('Failed to generate staff ID:', err);
          }
        }
      }

      setStaff(staffList);
      setLastRefreshed(new Date());
    } catch (err: any) {
      console.error('Fetch staff error:', err);
      const handled = handleApiError(err, 'fetchStaff');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        addToast('error', err instanceof Error ? err.message : 'Failed to load staff');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    fetchStaff(false);
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  // ---- Derived counts for summary cards ----------------------------------

  const counts = useMemo(() => {
    const base = {
      total: staff.length,
      admin: 0,
      doctor: 0,
      receptionist: 0,
      pharmacist: 0,
      billing_staff: 0,
      verified: 0,
      pending: 0,
    };
    return staff.reduce((acc, s) => {
      if (s.role in acc) acc[s.role as keyof typeof acc] += 1;
      if (s.email_verified) acc.verified += 1;
      else acc.pending += 1;
      return acc;
    }, base);
  }, [staff]);

  // ---- Filtered list -----------------------------------------------------

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return staff.filter(s => {
      const matchesRole = roleFilter === 'all' || s.role === roleFilter;
      if (!matchesRole) return false;
      if (!query) return true;
      const name = (s.full_name || '').toLowerCase();
      const staffId = (s.staff_id || '').toLowerCase();
      return name.includes(query) || staffId.includes(query);
    });
  }, [staff, searchQuery, roleFilter]);

  // ---- Add staff handlers with error handling -------------------------------

  const handleOpenAdd = () => {
    setAddName('');
    setAddRole('receptionist');
    setAddStaffId('');
    setAddEmail('');
    setShowAddModal(true);
  };

  const handleCloseAdd = () => {
    setShowAddModal(false);
    setAddName('');
    setAddRole('receptionist');
    setAddStaffId('');
    setAddEmail('');
    setAdding(false);
  };

  const handleAddStaff = async () => {
    const trimmedName = addName.trim();
    if (!trimmedName) {
      addToast('error', 'Name is required');
      return;
    }

    const email = addEmail.trim();
    if (!email) {
      addToast('error', 'Email is required');
      return;
    }

    try {
      setAdding(true);

      // Generate a new UUID for the profile
      const newId = generateUUID();

      // Generate staff ID
      const staffId = addStaffId.trim() || generateStaffId(addRole);

      // Check if staff ID already exists
      try {
        const { data: existing, error: checkError } = await supabase
          .from('profiles')
          .select('id')
          .eq('staff_id', staffId)
          .maybeSingle();

        if (checkError) {
          const handled = handleApiError(checkError, 'checkStaffId');
          if (!handled) {
            console.warn('Check existing error:', checkError);
          }
        }

        if (existing) {
          addToast('error', 'Staff ID already exists. Please use a different ID.');
          setAdding(false);
          return;
        }
      } catch (err) {
        console.warn('Error checking staff ID:', err);
      }

      // Check if email already exists
      try {
        const { data: existingEmail, error: emailCheckError } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', email)
          .maybeSingle();

        if (emailCheckError) {
          const handled = handleApiError(emailCheckError, 'checkEmail');
          if (!handled) {
            console.warn('Email check error:', emailCheckError);
          }
        }

        if (existingEmail) {
          addToast('error', 'Email already exists. Please use a different email.');
          setAdding(false);
          return;
        }
      } catch (err) {
        console.warn('Error checking email:', err);
      }

      // Create profile with generated UUID
      const profileData = {
        id: newId,
        full_name: trimmedName,
        role: addRole,
        staff_id: staffId,
        email_verified: false,
        email: email,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log('Creating profile with data:', profileData);

      const { data: newProfile, error: createError } = await supabase
        .from('profiles')
        .insert([profileData])
        .select('*')
        .single();

      if (createError) {
        const handled = handleApiError(createError, 'createProfile');
        if (!handled) {
          addToast('error', `Failed to create profile: ${createError.message}`);
        }
        setAdding(false);
        return;
      }

      if (!newProfile) {
        addToast('error', 'No profile data returned');
        setAdding(false);
        return;
      }

      // If role is doctor, also create doctor entry
      if (addRole === 'doctor' && newProfile) {
        try {
          const licenseNumber = `LIC-${String(Date.now()).slice(-6)}`;
          const doctorData = {
            profile_id: newProfile.id,
            specialization: 'General Medicine',
            license_number: licenseNumber,
            consultation_fee: 0,
            is_available: true,
            availability: {
              monday: [{ start: '09:00', end: '17:00' }],
              tuesday: [{ start: '09:00', end: '17:00' }],
              wednesday: [{ start: '09:00', end: '17:00' }],
              thursday: [{ start: '09:00', end: '17:00' }],
              friday: [{ start: '09:00', end: '17:00' }],
              saturday: [],
              sunday: []
            }
          };

          const { error: doctorError } = await supabase
            .from('doctors')
            .insert([doctorData]);

          if (doctorError) {
            const handled = handleApiError(doctorError, 'createDoctor');
            if (!handled) {
              console.warn('Doctor creation failed (non-critical):', doctorError);
            }
          }
        } catch (doctorErr: any) {
          const handled = handleApiError(doctorErr, 'createDoctor');
          if (!handled) {
            console.warn('Doctor creation failed (non-critical):', doctorErr);
          }
        }
      }

      addToast('success', `Staff member added successfully! Staff ID: ${staffId}`);

      const newStaffMember: StaffMember = {
        id: newProfile.id,
        full_name: newProfile.full_name,
        role: newProfile.role,
        staff_id: newProfile.staff_id,
        email_verified: newProfile.email_verified || false,
        created_at: newProfile.created_at || new Date().toISOString(),
        updated_at: newProfile.updated_at,
        email: newProfile.email,
      };

      setStaff(prev => [newStaffMember, ...prev]);
      handleCloseAdd();
    } catch (err: any) {
      console.error('Add staff error:', err);
      const handled = handleApiError(err, 'addStaff');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to add staff');
      }
    } finally {
      setAdding(false);
    }
  };

  // ---- View handlers -----------------------------------------------------

  const handleOpenView = (member: StaffMember) => {
    setViewingStaff(member);
    setShowViewModal(true);
  };

  const handleCloseView = () => {
    setShowViewModal(false);
    setViewingStaff(null);
  };

  // ---- Edit handlers with error handling ---------------------------------

  const handleOpenEdit = (member: StaffMember) => {
    setEditingStaff(member);
    setEditName(member.full_name || '');
    setEditRole(member.role);
    setShowEditModal(true);
  };

  const handleCloseEdit = () => {
    setShowEditModal(false);
    setEditingStaff(null);
    setEditName('');
    setEditRole('receptionist');
  };

  const handleSaveEdit = async () => {
    if (!editingStaff) return;

    const trimmedName = editName.trim();
    if (!trimmedName) {
      addToast('error', 'Name cannot be empty');
      return;
    }

    try {
      setSaving(true);

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: trimmedName,
          role: editRole,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingStaff.id);

      if (updateError) {
        const handled = handleApiError(updateError, 'updateProfile');
        if (!handled) throw updateError;
      }

      addToast('success', 'Staff member updated successfully');

      setStaff(prev =>
        prev.map(s =>
          s.id === editingStaff.id
            ? { ...s, full_name: trimmedName, role: editRole }
            : s,
        ),
      );

      handleCloseEdit();
    } catch (err: any) {
      console.error('Update error:', err);
      const handled = handleApiError(err, 'saveEdit');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update staff');
      }
    } finally {
      setSaving(false);
    }
  };

  // ---- Delete handlers with error handling --------------------------------

  const handleOpenDelete = (member: StaffMember) => {
    setDeletingStaff(member);
    setShowDeleteModal(true);
  };

  const handleCloseDelete = () => {
    setShowDeleteModal(false);
    setDeletingStaff(null);
    setDeleting(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStaff) return;

    try {
      setDeleting(true);

      // Check if doctor exists
      const { data: doctorData, error: doctorFetchError } = await supabase
        .from('doctors')
        .select('id')
        .eq('profile_id', deletingStaff.id)
        .maybeSingle();

      if (doctorFetchError) {
        const handled = handleApiError(doctorFetchError, 'fetchDoctorForDelete');
        if (!handled) {
          console.warn('Doctor fetch error:', doctorFetchError);
        }
      }

      // Delete doctor if exists
      if (doctorData) {
        const { error: doctorDeleteError } = await supabase
          .from('doctors')
          .delete()
          .eq('profile_id', deletingStaff.id);

        if (doctorDeleteError) {
          const handled = handleApiError(doctorDeleteError, 'deleteDoctor');
          if (!handled) {
            console.warn('Doctor delete error:', doctorDeleteError);
          }
        }
      }

      // Delete profile
      const { error: deleteProfileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', deletingStaff.id);

      if (deleteProfileError) {
        const handled = handleApiError(deleteProfileError, 'deleteProfile');
        if (!handled) throw deleteProfileError;
      }

      addToast('success', 'Staff member deleted successfully');

      setStaff(prev => prev.filter(s => s.id !== deletingStaff.id));
      handleCloseDelete();
    } catch (err: any) {
      console.error('Delete error:', err);
      const handled = handleApiError(err, 'confirmDelete');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to delete staff');
      }
    } finally {
      setDeleting(false);
    }
  };

  // ---- Summary cards config ----------------------------------------------

  const summaryCards = [
    {
      label: 'Total Staff',
      value: counts.total,
      icon: Users,
      color: 'text-slate-700',
      bg: 'bg-slate-100',
    },
    {
      label: 'Doctors',
      value: counts.doctor,
      icon: Stethoscope,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
    },
    {
      label: 'Receptionists',
      value: counts.receptionist,
      icon: Clipboard,
      color: 'text-teal-700',
      bg: 'bg-teal-50',
    },
    {
      label: 'Pharmacists',
      value: counts.pharmacist,
      icon: Pill,
      color: 'text-orange-700',
      bg: 'bg-orange-50',
    },
    {
      label: 'Billing Staff',
      value: counts.billing_staff,
      icon: Receipt,
      color: 'text-green-700',
      bg: 'bg-green-50',
    },
  ];

  // ---- Loading state -----------------------------------------------------

  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-blue-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading staff...</p>
        </div>
      </div>
    );
  }

  // ---- Error state -------------------------------------------------------

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-6 p-8">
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
              onClick={() => window.location.href = '/dashboard'}
            >
              Go to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---- Render -------------------------------------------------------------

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <UserCog size={28} className="text-blue-600" />
            Staff Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            View and manage all hospital staff members
            <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
              {staff.length} staff
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={handleOpenAdd}
          >
            Add Staff
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className="flex flex-col gap-2 hover:shadow-md transition-shadow">
            <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
              <Icon size={20} className={color} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle size={20} className="text-green-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-600">Verified</p>
            <p className="text-xl font-bold text-green-600">{counts.verified}</p>
          </div>
        </div>
        <div className="bg-amber-50 rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
            <XCircle size={20} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-600">Pending</p>
            <p className="text-xl font-bold text-amber-600">{counts.pending}</p>
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <Users size={20} className="text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-600">Active Staff</p>
            <p className="text-xl font-bold text-blue-600">{counts.total}</p>
          </div>
        </div>
        <div className="bg-slate-50 rounded-lg p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
            <Calendar size={20} className="text-slate-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-600">Last Updated</p>
            <p className="text-sm font-bold text-slate-600">
              {lastRefreshed ? lastRefreshed.toLocaleTimeString() : '--:--'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or staff ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value as RoleFilter)}
            className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors bg-white cursor-pointer"
          >
            <option value="all">All Roles</option>
            {ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-400 ml-auto">
          {filteredStaff.length} of {staff.length} staff shown
        </span>
      </Card>

      {/* Staff Table */}
      {filteredStaff.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <UserCog size={48} className="text-slate-300 mb-4" />
          <p className="text-slate-600 font-medium mb-1">No staff members found</p>
          <p className="text-slate-500 text-sm">
            {searchQuery || roleFilter !== 'all'
              ? 'Try adjusting your search or filter criteria'
              : 'Add a staff member to get started'}
          </p>
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={handleOpenAdd}
            className="mt-4"
          >
            Add Staff
          </Button>
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Staff ID</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Name</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Role</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Status</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Joined</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStaff.map(member => {
                  const RoleIcon = ROLE_ICON[member.role] || Users;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50 transition-colors duration-150 group">
                      <td className="px-6 py-4">
                        <span className="text-sm font-mono font-medium text-slate-700">
                          {member.staff_id || <span className="text-slate-400 italic">Unassigned</span>}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${ROLE_AVATAR[member.role]}`}>
                            {getInitials(member.full_name)}
                          </div>
                          <div>
                            <span className="text-sm font-medium text-slate-800">
                              {member.full_name || <span className="text-slate-400 italic">No name set</span>}
                            </span>
                            <div className="flex items-center gap-1 mt-0.5">
                              <RoleIcon size={10} className="text-slate-400" />
                              <span className="text-xs text-slate-400 capitalize">{member.role.replace('_', ' ')}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${ROLE_BADGE[member.role]}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${ROLE_DOT[member.role]}`} />
                          {ROLE_LABELS[member.role] || member.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {member.email_verified ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700">
                            <CheckCircle size={16} className="text-green-500" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600">
                            <XCircle size={16} className="text-amber-400" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-slate-600">{formatDate(member.created_at)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenView(member)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={14} /> View
                          </button>
                          <button
                            onClick={() => handleOpenEdit(member)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={14} /> Edit
                          </button>
                          <button
                            onClick={() => handleOpenDelete(member)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseAdd} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <UserPlus size={20} className="text-blue-600" /> Add Staff Member
              </h2>
              <button onClick={handleCloseAdd} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={addName}
                  onChange={e => setAddName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={e => setAddEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors"
                  placeholder="Enter email address"
                />
                <p className="text-xs text-slate-400 mt-1">Email must be unique</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Role <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={addRole}
                    onChange={e => setAddRole(e.target.value as UserRole)}
                    className="w-full appearance-none px-3 py-2.5 pr-9 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors bg-white cursor-pointer"
                  >
                    {ROLE_OPTIONS.map(role => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                  </select>
                  <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
                {addRole === 'doctor' && <p className="text-xs text-blue-600 mt-1.5 flex items-center gap-1"><Stethoscope size={12} /> Doctor will also be added to the Doctors list</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Staff ID <span className="text-slate-400 text-xs">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={addStaffId}
                  onChange={e => setAddStaffId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors"
                  placeholder="Leave blank to auto-generate"
                />
                <p className="text-xs text-slate-400 mt-1">Auto-generated: {generateStaffId(addRole)}</p>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={handleCloseAdd} disabled={adding}>Cancel</Button>
              <Button variant="primary" icon={<UserPlus size={16} />} loading={adding} onClick={handleAddStaff}>Add Staff</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && viewingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseView} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Eye size={20} className="text-blue-600" /> Staff Details
              </h2>
              <button onClick={handleCloseView} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold ${ROLE_AVATAR[viewingStaff.role]}`}>
                  {getInitials(viewingStaff.full_name)}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-800">{viewingStaff.full_name || 'No name set'}</h3>
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${ROLE_BADGE[viewingStaff.role]}`}>
                    {ROLE_LABELS[viewingStaff.role] || viewingStaff.role}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Staff ID</p>
                  <p className="text-sm font-medium text-slate-800 font-mono">{viewingStaff.staff_id || 'Unassigned'}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Status</p>
                  <p className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                    {viewingStaff.email_verified ? (
                      <><CheckCircle size={16} className="text-green-500" /> Verified</>
                    ) : (
                      <><XCircle size={16} className="text-amber-400" /> Pending</>
                    )}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg col-span-2">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Joined</p>
                  <p className="text-sm font-medium text-slate-800">{formatDate(viewingStaff.created_at)}</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={handleCloseView}>Close</Button>
              <Button variant="primary" icon={<Edit2 size={16} />} onClick={() => { handleCloseView(); handleOpenEdit(viewingStaff); }}>Edit</Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseEdit} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Edit2 size={20} className="text-blue-600" /> Edit Staff Member
              </h2>
              <button onClick={handleCloseEdit} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-5">
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-100">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${ROLE_AVATAR[editingStaff.role]}`}>
                  {getInitials(editingStaff.full_name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{editingStaff.full_name || 'No name set'}</p>
                  <p className="text-xs text-slate-500 font-mono">{editingStaff.staff_id || 'Unassigned'}</p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
                <div className="relative">
                  <select
                    value={editRole}
                    onChange={e => setEditRole(e.target.value as UserRole)}
                    className="w-full appearance-none px-3 py-2.5 pr-9 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors bg-white cursor-pointer"
                  >
                    {ROLE_OPTIONS.map(role => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                  </select>
                  <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><CheckCircle size={12} /> Status</p>
                  <p className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                    {editingStaff.email_verified ? <><ShieldCheck size={14} className="text-green-500" /> Verified</> : <><XCircle size={14} className="text-amber-400" /> Pending</>}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><Calendar size={12} /> Joined</p>
                  <p className="text-sm font-medium text-slate-800">{formatDate(editingStaff.created_at)}</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={handleCloseEdit} disabled={saving}>Cancel</Button>
              <Button variant="primary" icon={<Edit2 size={16} />} loading={saving} onClick={handleSaveEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && deletingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseDelete} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-full"><Trash2 size={20} className="text-red-600" /></div>
              <h2 className="text-lg font-semibold text-slate-800">Delete Staff Member</h2>
            </div>
            <div className="p-6">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete <span className="font-semibold text-slate-800">{deletingStaff.full_name || 'this staff member'}</span>? This action cannot be undone.
              </p>
              {deletingStaff.role === 'doctor' && (
                <p className="text-sm text-amber-600 mt-3 flex items-center gap-2 bg-amber-50 p-3 rounded-lg">
                  <ShieldCheck size={16} className="text-amber-500" /> This staff member is a doctor. Their doctor profile will also be deleted.
                </p>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={handleCloseDelete} disabled={deleting}>Cancel</Button>
              <Button variant="danger" icon={<Trash2 size={16} />} loading={deleting} onClick={handleConfirmDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}