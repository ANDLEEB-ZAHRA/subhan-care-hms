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
} from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';
import { supabase } from '../../services/supabase';
import { createNotification } from '../../services/hospitalService';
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

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [stockFilter, setStockFilter] = useState<StockStatus>('all');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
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
  // Data fetching
  // -------------------------------------------------------------------------

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('inventory')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems((data ?? []) as InventoryItem[]);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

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
        const { data, error } = await supabase
          .from('inventory')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        addToast('success', 'Inventory item added successfully');

        // Fire low-stock / near-expiry notifications for newly created items
        const newItem = data as InventoryItem;
        const stock = getStockState(newItem);
        const expiry = getExpiryState(newItem);

        if (stock === 'out' || stock === 'low') {
          await createNotification({
            title: 'Low Inventory Alert',
            message: `${newItem.name} is ${stock === 'out' ? 'out of stock' : 'below reorder level'} (${newItem.quantity} ${newItem.unit} remaining).`,
            type: 'low_inventory',
            related_id: newItem.id,
            related_type: 'inventory',
          }).catch(() => {});
        }
        if (expiry === 'expired' || expiry === 'near') {
          await createNotification({
            title: expiry === 'expired' ? 'Expired Stock' : 'Expiring Soon',
            message: `${newItem.name} ${expiry === 'expired' ? 'has expired' : `expires on ${formatDate(newItem.expiry_date)}`}.`,
            type: 'low_inventory',
            related_id: newItem.id,
            related_type: 'inventory',
          }).catch(() => {});
        }
      } else if (modalMode === 'edit' && selectedItem) {
        const { error } = await supabase
          .from('inventory')
          .update(payload)
          .eq('id', selectedItem.id);

        if (error) throw error;

        addToast('success', 'Inventory item updated successfully');

        // Check for new low-stock condition after edit
        const updated: InventoryItem = { ...selectedItem, ...payload };
        const stock = getStockState(updated);
        if (stock === 'out' || stock === 'low') {
          await createNotification({
            title: 'Low Inventory Alert',
            message: `${updated.name} is ${stock === 'out' ? 'out of stock' : 'below reorder level'} (${updated.quantity} ${updated.unit} remaining).`,
            type: 'low_inventory',
            related_id: updated.id,
            related_type: 'inventory',
          }).catch(() => {});
        }
      }

      handleCloseModal();
      fetchItems();
    } catch (err) {
      addToast('error', getErrorMessage(err, 'Failed to save inventory item'));
    } finally {
      setFormLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // Delete handler
  // -------------------------------------------------------------------------

  const handleDeleteClick = (item: InventoryItem) => {
    setItemToDelete(item);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setDeleteLoading(true);
      const { error } = await supabase
        .from('inventory')
        .delete()
        .eq('id', itemToDelete.id);

      if (error) throw error;

      addToast('success', `${itemToDelete.name} deleted successfully`);
      setShowDeleteConfirm(false);
      setItemToDelete(null);
      fetchItems();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete item');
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
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-danger-100 text-danger-700">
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
      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-secondary-100 text-secondary-700">
        In Stock
      </span>
    );
  };

  const renderStockBar = (item: InventoryItem) => {
    const state = getStockState(item);
    const max = Math.max(item.reorder_level * 2, item.quantity, 1);
    const pct = Math.min(100, Math.round((item.quantity / max) * 100));

    let barColor = 'bg-secondary-500';
    if (state === 'out') barColor = 'bg-danger-500';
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
    let colorClass = 'text-secondary-600';
    let bgClass = '';
    let badge: React.ReactNode = null;

    if (state === 'expired') {
      colorClass = 'text-danger-700';
      bgClass = 'bg-danger-50';
      badge = (
        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-danger-100 text-danger-700 uppercase">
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

  // -------------------------------------------------------------------------
  // Summary card component
  // -------------------------------------------------------------------------

  const SummaryCard = ({
    icon,
    label,
    value,
    color,
    bgColor,
    ringColor,
  }: {
    icon: React.ReactNode;
    label: string;
    value: number;
    color: string;
    bgColor: string;
    ringColor: string;
  }) => (
    <Card className="relative overflow-hidden">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center ${ringColor}`}>
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
        </div>
      </div>
    </Card>
  );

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
        <Button icon={<Plus size={16} />} onClick={handleOpenCreate}>
          Add Item
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Package size={24} className="text-primary-600" />}
          label="Total Items"
          value={summary.total}
          color="text-primary-700"
          bgColor="bg-primary-100"
          ringColor="ring-2 ring-primary-50"
        />
        <SummaryCard
          icon={<TrendingDown size={24} className="text-amber-600" />}
          label="Low Stock"
          value={summary.lowStock}
          color="text-amber-700"
          bgColor="bg-amber-100"
          ringColor="ring-2 ring-amber-50"
        />
        <SummaryCard
          icon={<Clock size={24} className="text-orange-600" />}
          label="Expiring Soon"
          value={summary.expiringSoon}
          color="text-orange-700"
          bgColor="bg-orange-100"
          ringColor="ring-2 ring-orange-50"
        />
        <SummaryCard
          icon={<PackageX size={24} className="text-danger-600" />}
          label="Out of Stock"
          value={summary.outOfStock}
          color="text-danger-700"
          bgColor="bg-danger-100"
          ringColor="ring-2 ring-danger-50"
        />
      </div>

      {/* Alerts banner */}
      {(summary.expired > 0 || summary.outOfStock > 0) && (
        <div className={`flex items-center gap-3 p-4 rounded-lg border ${
          summary.expired > 0
            ? 'bg-danger-50 border-danger-200'
            : 'bg-amber-50 border-amber-200'
        }`}>
          <AlertTriangle
            size={20}
            className={summary.expired > 0 ? 'text-danger-600' : 'text-amber-600'}
          />
          <p className={`text-sm font-medium ${
            summary.expired > 0 ? 'text-danger-800' : 'text-amber-800'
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

        <Button
          variant="ghost"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={fetchItems}
        >
          Refresh
        </Button>
      </Card>

      {/* Inventory Table */}
      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={32} className="text-primary-600 animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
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
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Name</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Type</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Stock</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Reorder Level</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Expiry</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map(item => {
                  const stockState = getStockState(item);
                  const rowBg =
                    getExpiryState(item) === 'expired'
                      ? 'bg-danger-50/30'
                      : stockState === 'out'
                        ? 'bg-slate-50/50'
                        : 'hover:bg-slate-50';

                  return (
                    <tr key={item.id} className={`transition-colors ${rowBg}`}>
                      {/* Name + category */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                            item.type === 'medication'
                              ? 'bg-primary-100 text-primary-700'
                              : 'bg-secondary-100 text-secondary-700'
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
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                          item.type === 'medication'
                            ? 'bg-primary-50 text-primary-700'
                            : 'bg-secondary-50 text-secondary-700'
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
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-2 text-slate-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={16} />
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleCloseModal} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                {modalMode === 'create' ? (
                  <>
                    <Plus size={20} className="text-primary-600" />
                    Add Inventory Item
                  </>
                ) : (
                  <>
                    <Edit2 size={20} className="text-primary-600" />
                    Edit Inventory Item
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
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Item Name <span className="text-danger-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => handleFieldChange('name', e.target.value)}
                  className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                    formErrors.name ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                  }`}
                  placeholder="e.g., Paracetamol 500mg"
                />
                {formErrors.name && (
                  <p className="text-xs text-danger-500 mt-1">{formErrors.name}</p>
                )}
              </div>

              {/* Type & Category */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Type <span className="text-danger-500">*</span>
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
                    Quantity <span className="text-danger-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.quantity}
                    onChange={e => handleFieldChange('quantity', Number(e.target.value))}
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                      formErrors.quantity ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                    placeholder="0"
                  />
                  {formErrors.quantity && (
                    <p className="text-xs text-danger-500 mt-1">{formErrors.quantity}</p>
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
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                      formErrors.reorder_level ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                    placeholder="0"
                  />
                  {formErrors.reorder_level && (
                    <p className="text-xs text-danger-500 mt-1">{formErrors.reorder_level}</p>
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
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                      formErrors.price_per_unit ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                    placeholder="0"
                  />
                  {formErrors.price_per_unit && (
                    <p className="text-xs text-danger-500 mt-1">{formErrors.price_per_unit}</p>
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
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 ${
                      formErrors.expiry_date ? 'border-danger-400' : 'border-slate-200 focus:border-primary-500'
                    }`}
                  />
                  {formErrors.expiry_date && (
                    <p className="text-xs text-danger-500 mt-1">{formErrors.expiry_date}</p>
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
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    formData.is_active ? 'bg-secondary-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      formData.is_active ? 'translate-x-6' : 'translate-x-1'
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
              <div className="flex gap-3 pt-4">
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
                >
                  {modalMode === 'create' ? 'Add Item' : 'Save Changes'}
                </Button>
              </div>
            </form>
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
                <div className="w-12 h-12 rounded-full bg-danger-100 flex items-center justify-center shrink-0">
                  <AlertTriangle size={24} className="text-danger-600" />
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
