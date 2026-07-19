// src/pages/dashboard/InventoryPage.tsx

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Package,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  Loader2,
  Filter,
  RefreshCw,
  PackageX,
  PackageCheck,
  Clock,
  Calendar,
  TrendingDown,
  Pill,
  Box,
  Eye,
  AlertCircle,
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';
import { createNotification } from '../../services/hospitalService';
import { handleApiError } from '../../services/apiErrorHandler';
import { getErrorMessage } from '../../utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ItemType = 'medication' | 'supply';
type StockStatus = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type Unit = 'tablets' | 'bottles' | 'boxes' | 'vials' | 'pieces' | 'kits' | 'ml' | 'mg';

interface InventoryItem {
  id: string;
  name: string;
  type: ItemType;
  category: string | null;
  quantity: number;
  unit: Unit;
  reorder_level: number;
  batch_number: string | null;
  expiry_date: string | null;
  supplier: string | null;
  price_per_unit: number | null;
  is_active: boolean;
  created_at: string;
}

interface InventoryFormData {
  name: string;
  type: ItemType;
  category: string;
  quantity: number;
  unit: Unit;
  reorder_level: number;
  batch_number: string;
  expiry_date: string;
  supplier: string;
  price_per_unit: number;
  is_active: boolean;
}

const EMPTY_FORM: InventoryFormData = {
  name: '',
  type: 'medication',
  category: '',
  quantity: 0,
  unit: 'tablets',
  reorder_level: 0,
  batch_number: '',
  expiry_date: '',
  supplier: '',
  price_per_unit: 0,
  is_active: true,
};

const TYPE_OPTIONS: ItemType[] = ['medication', 'supply'];
const UNIT_OPTIONS: Unit[] = ['tablets', 'bottles', 'boxes', 'vials', 'pieces', 'kits', 'ml', 'mg'];
const NEAR_EXPIRY_DAYS = 30;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatCurrency(value: number | null): string {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(value);
}

type ExpiryState = 'expired' | 'near' | 'ok' | 'none';

function getExpiryState(item: InventoryItem): ExpiryState {
  const days = daysUntil(item.expiry_date);
  if (days === null) return 'none';
  if (days < 0) return 'expired';
  if (days <= NEAR_EXPIRY_DAYS) return 'near';
  return 'ok';
}

type StockState = 'out' | 'low' | 'ok';

function getStockState(item: InventoryItem): StockState {
  if (item.quantity <= 0) return 'out';
  if (item.quantity <= item.reorder_level) return 'low';
  return 'ok';
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function InventoryPage() {
  const { toasts, addToast, removeToast } = useToast();

  // Data state
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [stockFilter, setStockFilter] = useState<StockStatus>('all');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<InventoryFormData>(EMPTY_FORM);

  // -------------------------------------------------------------------------
  // Data fetching with error handling
  // -------------------------------------------------------------------------

  const fetchItems = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('inventory')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        const handled = handleApiError(fetchError, 'fetchInventory');
        if (!handled) throw fetchError;
      }

      setItems((data ?? []) as InventoryItem[]);
    } catch (err: any) {
      const handled = handleApiError(err, 'InventoryPage');
      if (!handled) {
        setError(err instanceof Error ? err.message : 'Failed to load inventory');
        addToast('error', err instanceof Error ? err.message : 'Failed to load inventory');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Handle refresh
  const handleRefresh = () => {
    fetchItems(false);
  };

  // -------------------------------------------------------------------------
  // Derived / memoised values
  // -------------------------------------------------------------------------

  const summary = useMemo(() => {
    let lowStock = 0;
    let outOfStock = 0;
    let expiringSoon = 0;
    let expired = 0;

    for (const item of items) {
      const stock = getStockState(item);
      if (stock === 'out') outOfStock++;
      else if (stock === 'low') lowStock++;

      const expiry = getExpiryState(item);
      if (expiry === 'expired') expired++;
      else if (expiry === 'near') expiringSoon++;
    }

    return {
      total: items.length,
      lowStock,
      outOfStock,
      expiringSoon,
      expired,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter(item => {
      // Search
      if (query) {
        const haystack = [
          item.name,
          item.category ?? '',
          item.batch_number ?? '',
          item.supplier ?? '',
        ].join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      // Type filter
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;

      // Stock filter
      if (stockFilter !== 'all') {
        const stock = getStockState(item);
        if (stockFilter === 'in_stock' && stock !== 'ok') return false;
        if (stockFilter === 'low_stock' && stock !== 'low') return false;
        if (stockFilter === 'out_of_stock' && stock !== 'out') return false;
      }

      return true;
    });
  }, [items, searchQuery, typeFilter, stockFilter]);

  // -------------------------------------------------------------------------
  // Form handlers
  // -------------------------------------------------------------------------

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setFormErrors({});
  };

  const handleOpenCreate = () => {
    resetForm();
    setModalMode('create');
    setSelectedItem(null);
    setShowModal(true);
  };

  const handleOpenView = (item: InventoryItem) => {
    setSelectedItem(item);
    setModalMode('view');
    setShowModal(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setFormData({
      name: item.name,
      type: item.type,
      category: item.category ?? '',
      quantity: item.quantity,
      unit: item.unit,
      reorder_level: item.reorder_level,
      batch_number: item.batch_number ?? '',
      expiry_date: item.expiry_date ?? '',
      supplier: item.supplier ?? '',
      price_per_unit: item.price_per_unit ?? 0,
      is_active: item.is_active,
    });
    setSelectedItem(item);
    setModalMode('edit');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedItem(null);
    resetForm();
  };

  const handleFieldChange = <K extends keyof InventoryFormData>(
    field: K,
    value: InventoryFormData[K],
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Item name is required';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (formData.quantity < 0) {
      errors.quantity = 'Quantity cannot be negative';
    }

    if (formData.reorder_level < 0) {
      errors.reorder_level = 'Reorder level cannot be negative';
    }

    if (formData.price_per_unit < 0) {
      errors.price_per_unit = 'Price cannot be negative';
    }

    if (formData.expiry_date) {
      const expiry = new Date(formData.expiry_date);
      if (isNaN(expiry.getTime())) {
        errors.expiry_date = 'Invalid expiry date';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setFormLoading(true);

      const payload = {
        name: formData.name.trim(),
        type: formData.type,
        category: formData.category.trim() || null,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        reorder_level: Number(formData.reorder_level),
        batch_number: formData.batch_number.trim() || null,
        expiry_date: formData.expiry_date || null,
        supplier: formData.supplier.trim() || null,
        price_per_unit: formData.price_per_unit ? Number(formData.price_per_unit) : null,
        is_active: formData.is_active,
      };

      if (modalMode === 'create') {
        const { data, error: insertError } = await supabase
          .from('inventory')
          .insert(payload)
          .select()
          .single();

        if (insertError) {
          const handled = handleApiError(insertError, 'createInventory');
          if (!handled) throw insertError;
        }

        addToast('success', 'Inventory item added successfully');

        const newItem = data as InventoryItem;
        const stock = getStockState(newItem);
        const expiry = getExpiryState(newItem);

        if (stock === 'out' || stock === 'low') {
          try {
            await createNotification({
              title: 'Low Inventory Alert',
              message: `${newItem.name} is ${stock === 'out' ? 'out of stock' : 'below reorder level'} (${newItem.quantity} ${newItem.unit} remaining).`,
              type: 'low_inventory',
              related_id: newItem.id,
              related_type: 'inventory',
            });
          } catch (notifErr) {
            console.error('Failed to create notification:', notifErr);
          }
        }
        if (expiry === 'expired' || expiry === 'near') {
          try {
            await createNotification({
              title: expiry === 'expired' ? 'Expired Stock' : 'Expiring Soon',
              message: `${newItem.name} ${expiry === 'expired' ? 'has expired' : `expires on ${formatDate(newItem.expiry_date)}`}.`,
              type: 'low_inventory',
              related_id: newItem.id,
              related_type: 'inventory',
            });
          } catch (notifErr) {
            console.error('Failed to create notification:', notifErr);
          }
        }
      } else if (modalMode === 'edit' && selectedItem) {
        const { error: updateError } = await supabase
          .from('inventory')
          .update(payload)
          .eq('id', selectedItem.id);

        if (updateError) {
          const handled = handleApiError(updateError, 'updateInventory');
          if (!handled) throw updateError;
        }

        addToast('success', 'Inventory item updated successfully');

        const updated: InventoryItem = { ...selectedItem, ...payload };
        const stock = getStockState(updated);
        if (stock === 'out' || stock === 'low') {
          try {
            await createNotification({
              title: 'Low Inventory Alert',
              message: `${updated.name} is ${stock === 'out' ? 'out of stock' : 'below reorder level'} (${updated.quantity} ${updated.unit} remaining).`,
              type: 'low_inventory',
              related_id: updated.id,
              related_type: 'inventory',
            });
          } catch (notifErr) {
            console.error('Failed to create notification:', notifErr);
          }
        }
      }

      handleCloseModal();
      fetchItems(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleSubmit');
      if (!handled) {
        addToast('error', getErrorMessage(err, 'Failed to save inventory item'));
      }
    } finally {
      setFormLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // Delete handler with error handling
  // -------------------------------------------------------------------------

  const handleDeleteClick = (item: InventoryItem) => {
    setItemToDelete(item);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setDeleteLoading(true);
      const { error: deleteError } = await supabase
        .from('inventory')
        .delete()
        .eq('id', itemToDelete.id);

      if (deleteError) {
        const handled = handleApiError(deleteError, 'deleteInventory');
        if (!handled) throw deleteError;
      }

      addToast('success', `${itemToDelete.name} deleted successfully`);
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      fetchItems(false);
    } catch (err: any) {
      const handled = handleApiError(err, 'handleConfirmDelete');
      if (!handled) {
        addToast('error', err instanceof Error ? err.message : 'Failed to delete item');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
    setItemToDelete(null);
  };

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const renderStockBadge = (item: InventoryItem) => {
    const state = getStockState(item);
    if (state === 'out') {
      return (
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
          Out of Stock
        </span>
      );
    }
    if (state === 'low') {
      return (
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
          Low Stock
        </span>
      );
    }
    return (
      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
        In Stock
      </span>
    );
  };

  const renderStockBar = (item: InventoryItem) => {
    const state = getStockState(item);
    const max = Math.max(item.reorder_level * 2, item.quantity, 1);
    const pct = Math.min(100, Math.round((item.quantity / max) * 100));

    let barColor = 'bg-emerald-500';
    if (state === 'out') barColor = 'bg-red-500';
    else if (state === 'low') barColor = 'bg-amber-500';

    return (
      <div className="flex items-center gap-2 min-w-[120px]">
        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} transition-all duration-500`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
          {item.quantity} {item.unit}
        </span>
      </div>
    );
  };

  const renderExpiryCell = (item: InventoryItem) => {
    if (!item.expiry_date) {
      return <span className="text-sm text-slate-400">No expiry</span>;
    }

    const state = getExpiryState(item);
    const days = daysUntil(item.expiry_date);
    let colorClass = 'text-emerald-600';
    let bgClass = '';
    let badge: React.ReactNode = null;

    if (state === 'expired') {
      colorClass = 'text-red-700';
      bgClass = 'bg-red-50';
      badge = (
        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 uppercase">
          Expired
        </span>
      );
    } else if (state === 'near') {
      colorClass = 'text-amber-700';
      bgClass = 'bg-amber-50';
      badge = (
        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 uppercase">
          {days}d left
        </span>
      );
    } else {
      colorClass = 'text-slate-600';
    }

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${bgClass} ${colorClass}`}>
        <Calendar size={12} className="mr-1" />
        {formatDate(item.expiry_date)}
        {badge}
      </span>
    );
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary-600 animate-spin" />
          <p className="text-slate-500 text-sm">Loading inventory...</p>
        </div>
      </div>
    );
  }

  // Error state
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

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package size={28} className="text-primary-600" />
            Inventory Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage medicines, supplies, and stock levels
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            Refresh
          </Button>
          <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
            Add Item
          </Button>
        </div>
      </div>

      {/* Summary Cards - All Different Colors - NO REPEATED COLORS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Items - Primary/Blue */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Package size={24} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-700">{summary.total}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Total Items</p>
            </div>
          </div>
        </Card>

        {/* Low Stock - Amber/Yellow */}
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <TrendingDown size={24} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-700">{summary.lowStock}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Low Stock</p>
            </div>
          </div>
        </Card>

        {/* Expiring Soon - Purple/Indigo */}
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Clock size={24} className="text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-700">{summary.expiringSoon}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Expiring Soon</p>
            </div>
          </div>
        </Card>

        {/* Out of Stock - Rose/Pink */}
        <Card className="bg-gradient-to-br from-rose-50 to-rose-100 border-rose-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center">
              <PackageX size={24} className="text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-rose-700">{summary.outOfStock}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">Out of Stock</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Alerts banner */}
      {(summary.expired > 0 || summary.outOfStock > 0) && (
        <div className={`flex items-center gap-3 p-4 rounded-lg border ${summary.expired > 0
          ? 'bg-red-50 border-red-200'
          : 'bg-amber-50 border-amber-200'
          }`}>
          <AlertTriangle
            size={20}
            className={summary.expired > 0 ? 'text-red-600' : 'text-amber-600'}
          />
          <p className={`text-sm font-medium ${summary.expired > 0 ? 'text-red-800' : 'text-amber-800'
            }`}>
            {summary.expired > 0 && `${summary.expired} item(s) have expired and need disposal. `}
            {summary.outOfStock > 0 && `${summary.outOfStock} item(s) are out of stock and need restocking.`}
          </p>
        </div>
      )}

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, category, batch, supplier..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as 'all' | ItemType)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
          >
            <option value="all">All Types</option>
            <option value="medication">Medications</option>
            <option value="supply">Supplies</option>
          </select>

          <select
            value={stockFilter}
            onChange={e => setStockFilter(e.target.value as StockStatus)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
          >
            <option value="all">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </Card>

      {/* Inventory Table */}
      <Card padding="none">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Package size={48} className="text-slate-300 mb-4" />
            <p className="text-slate-600 font-medium mb-1">No inventory items found</p>
            <p className="text-slate-500 text-sm mb-4">
              {searchQuery || typeFilter !== 'all' || stockFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Add a new item to get started'}
            </p>
            <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
              Add Item
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-slate-100 border-b-2 border-slate-200">
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Name</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Type</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Stock</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Reorder Level</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Expiry</th>
                  <th className="text-left text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-center text-xs font-semibold text-slate-600 uppercase tracking-wider px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item, index) => {
                  const stockState = getStockState(item);
                  const rowBg =
                    getExpiryState(item) === 'expired'
                      ? 'bg-red-50/30'
                      : stockState === 'out'
                        ? 'bg-slate-50/50'
                        : index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50';

                  return (
                    <tr key={item.id} className={`hover:bg-slate-50 transition-colors ${rowBg}`}>
                      {/* Name + category */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.type === 'medication'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                            }`}>
                            {item.type === 'medication'
                              ? <Pill size={16} />
                              : <Box size={16} />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-800">{item.name}</p>
                            {item.category && (
                              <p className="text-xs text-slate-400">{item.category}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="px-5 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${item.type === 'medication'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-emerald-50 text-emerald-700'
                          }`}>
                          {item.type}
                        </span>
                      </td>

                      {/* Stock with progress bar */}
                      <td className="px-5 py-4">
                        {renderStockBar(item)}
                      </td>

                      {/* Reorder level */}
                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-600">
                          {item.reorder_level} {item.unit}
                        </span>
                      </td>

                      {/* Expiry */}
                      <td className="px-5 py-4">
                        {renderExpiryCell(item)}
                      </td>

                      {/* Status badge */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1">
                          {renderStockBadge(item)}
                          {!item.is_active && (
                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenView(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit / View Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                {modalMode === 'create' && (
                  <>
                    <Plus size={20} className="text-primary-600" />
                    Add Inventory Item
                  </>
                )}
                {modalMode === 'edit' && (
                  <>
                    <Edit2 size={20} className="text-primary-600" />
                    Edit Inventory Item
                  </>
                )}
                {modalMode === 'view' && selectedItem && (
                  <>
                    <Eye size={20} className="text-primary-600" />
                    Item Details
                  </>
                )}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            {modalMode === 'view' && selectedItem ? (
              <div className="p-6 flex flex-col gap-5">
                {/* Item Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-lg border border-blue-200/50">
                    <p className="text-xs text-blue-600 uppercase mb-1">Item Name</p>
                    <p className="font-semibold text-slate-800">{selectedItem.name}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-lg border border-purple-200/50">
                    <p className="text-xs text-purple-600 uppercase mb-1">Type</p>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${selectedItem.type === 'medication'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-emerald-50 text-emerald-700'
                      }`}>
                      {selectedItem.type}
                    </span>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-lg border border-amber-200/50">
                    <p className="text-xs text-amber-600 uppercase mb-1">Category</p>
                    <p className="font-semibold text-slate-800">{selectedItem.category || '-'}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-lg border border-emerald-200/50">
                    <p className="text-xs text-emerald-600 uppercase mb-1">Supplier</p>
                    <p className="font-semibold text-slate-800">{selectedItem.supplier || '-'}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-cyan-50 to-cyan-100/50 rounded-lg border border-cyan-200/50">
                    <p className="text-xs text-cyan-600 uppercase mb-1">Stock</p>
                    <p className="font-semibold text-slate-800">{selectedItem.quantity} {selectedItem.unit}</p>
                    <p className="text-sm text-slate-500">Reorder: {selectedItem.reorder_level} {selectedItem.unit}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-rose-50 to-rose-100/50 rounded-lg border border-rose-200/50">
                    <p className="text-xs text-rose-600 uppercase mb-1">Price per Unit</p>
                    <p className="font-semibold text-slate-800">{formatCurrency(selectedItem.price_per_unit)}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-indigo-50 to-indigo-100/50 rounded-lg border border-indigo-200/50">
                    <p className="text-xs text-indigo-600 uppercase mb-1">Batch Number</p>
                    <p className="font-semibold text-slate-800">{selectedItem.batch_number || '-'}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100/50 rounded-lg border border-orange-200/50">
                    <p className="text-xs text-orange-600 uppercase mb-1">Expiry Date</p>
                    <p className="font-semibold text-slate-800">{formatDate(selectedItem.expiry_date)}</p>
                  </div>
                  <div className="sm:col-span-2 p-4 bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-lg border border-slate-200/50">
                    <p className="text-xs text-slate-500 uppercase mb-1">Status</p>
                    <div className="flex items-center gap-2">
                      {renderStockBadge(selectedItem)}
                      {!selectedItem.is_active && (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="ghost"
                    fullWidth
                    onClick={handleCloseModal}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    fullWidth
                    icon={<Edit2 size={16} />}
                    onClick={() => {
                      const item = selectedItem;
                      setModalMode('edit');
                      handleOpenEdit(item);
                    }}
                  >
                    Edit Item
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Item Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => handleFieldChange('name', e.target.value)}
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.name ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                      }`}
                    placeholder="e.g., Paracetamol 500mg"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>
                  )}
                </div>

                {/* Type & Category */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.type}
                      onChange={e => handleFieldChange('type', e.target.value as ItemType)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    >
                      {TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={e => handleFieldChange('category', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      placeholder="e.g., Analgesics, Surgical"
                    />
                  </div>
                </div>

                {/* Quantity & Unit */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Quantity <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.quantity}
                      onChange={e => handleFieldChange('quantity', Number(e.target.value))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.quantity ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="0"
                    />
                    {formErrors.quantity && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.quantity}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Unit</label>
                    <select
                      value={formData.unit}
                      onChange={e => handleFieldChange('unit', e.target.value as Unit)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    >
                      {UNIT_OPTIONS.map(u => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Reorder Level & Price */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Reorder Level
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.reorder_level}
                      onChange={e => handleFieldChange('reorder_level', Number(e.target.value))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.reorder_level ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="0"
                    />
                    {formErrors.reorder_level && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.reorder_level}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Price per Unit (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={formData.price_per_unit}
                      onChange={e => handleFieldChange('price_per_unit', Number(e.target.value))}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.price_per_unit ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                      placeholder="0"
                    />
                    {formErrors.price_per_unit && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.price_per_unit}</p>
                    )}
                  </div>
                </div>

                {/* Batch Number & Expiry Date */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Batch Number</label>
                    <input
                      type="text"
                      value={formData.batch_number}
                      onChange={e => handleFieldChange('batch_number', e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                      placeholder="e.g., BN-2024-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Expiry Date</label>
                    <input
                      type="date"
                      value={formData.expiry_date}
                      onChange={e => handleFieldChange('expiry_date', e.target.value)}
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${formErrors.expiry_date ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
                        }`}
                    />
                    {formErrors.expiry_date && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.expiry_date}</p>
                    )}
                  </div>
                </div>

                {/* Supplier */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Supplier</label>
                  <input
                    type="text"
                    value={formData.supplier}
                    onChange={e => handleFieldChange('supplier', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                    placeholder="e.g., ABC Pharmaceuticals"
                  />
                </div>

                {/* Active toggle */}
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleFieldChange('is_active', !formData.is_active)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.is_active ? 'translate-x-6' : 'translate-x-1'
                        }`}
                    />
                  </button>
                  <div>
                    <p className="text-sm font-medium text-slate-700">Active</p>
                    <p className="text-xs text-slate-400">
                      Inactive items are hidden from active inventory lists
                    </p>
                  </div>
                </div>

                {/* Submit */}
                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="ghost"
                    fullWidth
                    onClick={handleCloseModal}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    fullWidth
                    loading={formLoading}
                    icon={formLoading ? undefined : (modalMode === 'create' ? <Plus size={16} /> : <PackageCheck size={16} />)}
                    className="bg-gradient-to-r from-primary-600 to-primary-700"
                  >
                    {modalMode === 'create' ? 'Add Item' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCancelDelete} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                  <AlertTriangle size={24} className="text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-800 mb-1">Delete Inventory Item</h3>
                  <p className="text-sm text-slate-500">
                    Are you sure you want to delete{' '}
                    <span className="font-semibold text-slate-700">{itemToDelete.name}</span>?
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={handleCancelDelete}
                  disabled={deleteLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  fullWidth
                  loading={deleteLoading}
                  icon={deleteLoading ? undefined : <Trash2 size={16} />}
                  onClick={handleConfirmDelete}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}