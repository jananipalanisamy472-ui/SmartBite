import React, { useEffect, useState, useCallback } from 'react';
import {
  Package,
  AlertTriangle,
  Plus,
  Truck,
  CalendarClock,
  ArrowUpDown,
  ShoppingCart,
  History,
  CheckCircle2,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatCard, StatusBadge, LoadingState, ErrorState, Modal } from '../components/UI';

export default function InventoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState('stock'); // stock | suppliers
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustDelta, setAdjustDelta] = useState(10);
  const [adjustReason, setAdjustReason] = useState('Daily restock');

  const [newItemOpen, setNewItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState({
    name: '',
    sku: '',
    category: 'Grains',
    quantity: 20,
    unit: 'kg',
    minThreshold: 10,
    reorderQuantity: 25,
    costPerUnit: 50,
    expiryDate: '',
    supplier: '',
  });

  const [newSupplierOpen, setNewSupplierOpen] = useState(false);
  const [supForm, setSupForm] = useState({
    name: '',
    company: '',
    contactPerson: '',
    phone: '',
    email: '',
    leadTimeDays: 2,
    categories: 'Vegetables, Grains',
  });

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [iRes, sRes] = await Promise.all([api.get('/inventory'), api.get('/inventory/suppliers')]);
      setItems(iRes.data.data || []);
      setSuppliers(sRes.data.data || []);
      if (sRes.data.data?.[0]) {
        setItemForm((prev) => ({ ...prev, supplier: prev.supplier || sRes.data.data[0]._id }));
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/inventory/${adjustModal._id}/adjust`, { delta: adjustDelta, reason: adjustReason });
      setAdjustModal(null);
      notify(`Updated ${adjustModal.name} stock.`);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handlePurchaseReq = async (item) => {
    try {
      await api.post(`/inventory/${item._id}/purchase-request`, {
        quantity: item.reorderQuantity,
        note: `Auto-reorder request from ${user?.name}`,
      });
      notify(`Purchase request raised for ${item.name} (+${item.reorderQuantity} ${item.unit}).`);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleUpdatePR = async (item, prId, status) => {
    try {
      await api.patch(`/inventory/${item._id}/purchase-request/${prId}`, { status });
      notify(`Purchase request marked ${status}.`);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inventory', {
        ...itemForm,
        supplier: itemForm.supplier || undefined,
        expiryDate: itemForm.expiryDate || undefined,
      });
      setNewItemOpen(false);
      notify(`Added ${itemForm.name} to inventory.`);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inventory/suppliers', {
        ...supForm,
        categories: supForm.categories.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setNewSupplierOpen(false);
      notify(`Supplier ${supForm.name} added.`);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  if (loading) return <LoadingState label="Loading inventory & supplier ledger..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const filtered = items.filter((i) => {
    if (categoryFilter !== 'All' && i.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && i.status !== statusFilter) return false;
    return true;
  });

  const lowCount = items.filter((i) => ['Low Stock', 'Critical'].includes(i.status)).length;
  const soon = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
  const expiringCount = items.filter((i) => i.expiryDate && new Date(i.expiryDate) <= soon).length;
  const pendingPRs = items.reduce(
    (s, i) => s + (i.purchaseRequests || []).filter((p) => p.status === 'Pending').length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Supply Chain & Expiry Monitor"
        title="Inventory & Suppliers"
        subtitle="Track ingredient stock levels, expiry dates, usage history, purchase requests, and verified suppliers."
        action={
          <>
            <div className="inline-flex rounded-2xl border border-[#ECE5F5] bg-white p-1">
              <button
                onClick={() => setTab('stock')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer ${tab === 'stock' ? 'bg-[#E6DDF5] text-[#353044]' : 'text-[#6E6682]'}`}
              >
                Ingredients ({items.length})
              </button>
              <button
                onClick={() => setTab('suppliers')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer ${tab === 'suppliers' ? 'bg-[#E6DDF5] text-[#353044]' : 'text-[#6E6682]'}`}
              >
                Suppliers ({suppliers.length})
              </button>
            </div>
            {tab === 'stock' ? (
              <button onClick={() => setNewItemOpen(true)} className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="h-4 w-4" /> Add Ingredient
              </button>
            ) : (
              isAdmin && (
                <button onClick={() => setNewSupplierOpen(true)} className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="h-4 w-4" /> Add Supplier
                </button>
              )
            )}
          </>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#BEE2CE] bg-[#DDF1E6] px-4 py-3 text-xs font-semibold text-[#246A4D]">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Tracked SKUs" value={items.length} subtitle="Active ingredients" icon={Package} tone="lavender" />
        <StatCard title="Low / Critical" value={lowCount} subtitle="Needs replenishment" icon={AlertTriangle} tone="pink" />
        <StatCard title="Expiring ≤ 4 Days" value={expiringCount} subtitle="Prioritize kitchen usage" icon={CalendarClock} tone="peach" />
        <StatCard title="Purchase Requests" value={pendingPRs} subtitle="Awaiting approval" icon={ShoppingCart} tone="mint" />
      </div>

      {tab === 'stock' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['All', 'In Stock', 'Low Stock', 'Critical', 'Expired'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  statusFilter === st ? 'bg-[#7A5EB0] text-white' : 'bg-white border border-[#ECE5F5] text-[#6E6682]'
                }`}
              >
                {st}
              </button>
            ))}
            <select
              className="sb-input w-auto text-xs py-1.5 ml-auto"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {['All', 'Grains', 'Vegetables', 'Dairy', 'Spices', 'Proteins', 'Oils', 'Packaging', 'Beverages'].map((c) => (
                <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
              ))}
            </select>
          </div>

          <div className="sb-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F4FD] border-b border-[#ECE5F5] text-[#5A418C]">
                  <tr>
                    <th className="p-4">Ingredient</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Quantity / Threshold</th>
                    <th className="p-4">Expiry</th>
                    <th className="p-4">Supplier</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECF9]">
                  {filtered.map((item) => {
                    const daysLeft = item.expiryDate
                      ? Math.ceil((new Date(item.expiryDate) - Date.now()) / (1000 * 60 * 60 * 24))
                      : null;
                    const pendingPR = (item.purchaseRequests || []).find((p) => p.status === 'Pending');
                    return (
                      <tr key={item._id} className="hover:bg-[#FDFBFE]">
                        <td className="p-4">
                          <p className="font-bold text-[#353044]">{item.name}</p>
                          <p className="text-[11px] text-[#6E6682] font-mono">{item.sku || 'SKU'} • ₹{item.costPerUnit}/{item.unit}</p>
                        </td>
                        <td className="p-4 text-[#6E6682]">{item.category}</td>
                        <td className="p-4">
                          <span className="font-display font-bold text-[#353044]">
                            {item.quantity} {item.unit}
                          </span>
                          <span className="text-[11px] text-[#6E6682] block">Min: {item.minThreshold} {item.unit}</span>
                        </td>
                        <td className="p-4">
                          {daysLeft !== null ? (
                            <span className={daysLeft <= 3 ? 'font-bold text-[#9E3859]' : 'text-[#6E6682]'}>
                              {daysLeft < 0 ? 'Expired' : `${daysLeft}d left`}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="p-4 text-[#6E6682]">{item.supplier?.name || '—'}</td>
                        <td className="p-4"><StatusBadge status={item.status} /></td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setAdjustModal(item);
                                setAdjustDelta(10);
                                setAdjustReason('Restock / Kitchen usage');
                              }}
                              className="rounded-xl bg-[#F3EEFC] px-2.5 py-1.5 text-[11px] font-bold text-[#5A418C] hover:bg-[#E6DDF5] cursor-pointer inline-flex items-center gap-1"
                            >
                              <ArrowUpDown className="h-3 w-3" /> Adjust
                            </button>
                            {pendingPR && isAdmin ? (
                              <button
                                onClick={() => handleUpdatePR(item, pendingPR._id, 'Received')}
                                className="rounded-xl bg-[#DDF1E6] px-2.5 py-1.5 text-[11px] font-bold text-[#246A4D] cursor-pointer"
                              >
                                Receive +{pendingPR.quantity}
                              </button>
                            ) : (
                              <button
                                onClick={() => handlePurchaseReq(item)}
                                className="rounded-xl bg-[#FBE5D6] px-2.5 py-1.5 text-[11px] font-bold text-[#9A5226] hover:bg-[#F7D6BF] cursor-pointer"
                              >
                                Request PO
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {suppliers.map((s) => (
            <div key={s._id} className="sb-card p-6 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-[#353044]">{s.name}</h3>
                  <p className="text-xs text-[#6E6682]">{s.company}</p>
                </div>
                <span className="rounded-full bg-[#DDF1E6] px-2.5 py-0.5 text-xs font-bold text-[#246A4D]">
                  {s.rating}★
                </span>
              </div>
              <div className="text-xs text-[#6E6682] space-y-1">
                <p><strong className="text-[#353044]">Contact:</strong> {s.contactPerson} • {s.phone}</p>
                <p><strong className="text-[#353044]">Email:</strong> {s.email}</p>
                <p><strong className="text-[#353044]">Lead time:</strong> {s.leadTimeDays} day(s)</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#F1EBF8]">
                {(s.categories || []).map((c) => (
                  <span key={c} className="rounded-full bg-[#F3EEFC] px-2.5 py-0.5 text-[10px] font-semibold text-[#5A418C]">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustModal)}
        onClose={() => setAdjustModal(null)}
        title={`Adjust Stock — ${adjustModal?.name || ''}`}
        subtitle={`Current stock: ${adjustModal?.quantity} ${adjustModal?.unit}. Use negative values for usage.`}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">Change ({adjustModal?.unit})</label>
              <input
                type="number"
                step="0.5"
                className="sb-input"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">Reason</label>
              <input
                className="sb-input"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                required
              />
            </div>
          </div>

          {adjustModal?.usageHistory?.length > 0 && (
            <div className="rounded-2xl bg-[#F8F4FD] p-3.5 space-y-2 max-h-40 overflow-y-auto">
              <p className="text-[11px] font-bold text-[#5A418C] flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" /> Recent Usage History
              </p>
              {adjustModal.usageHistory.slice(0, 5).map((u, idx) => (
                <div key={idx} className="flex justify-between text-[11px] text-[#6E6682]">
                  <span>{u.reason}</span>
                  <span className={u.change >= 0 ? 'font-bold text-[#246A4D]' : 'font-bold text-[#9E3859]'}>
                    {u.change >= 0 ? `+${u.change}` : u.change} {adjustModal.unit}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Save Stock Adjustment
          </button>
        </form>
      </Modal>

      {/* Add Ingredient Modal */}
      <Modal open={newItemOpen} onClose={() => setNewItemOpen(false)} title="Add Inventory Ingredient">
        <form onSubmit={handleAddItem} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="sb-input text-xs" placeholder="Ingredient Name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} required />
            <input className="sb-input text-xs" placeholder="SKU (e.g. VEG-010)" value={itemForm.sku} onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select className="sb-input text-xs" value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}>
              {['Grains', 'Vegetables', 'Dairy', 'Spices', 'Proteins', 'Oils', 'Packaging', 'Beverages'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" className="sb-input text-xs" placeholder="Quantity" value={itemForm.quantity} onChange={(e) => setItemForm({ ...itemForm, quantity: Number(e.target.value) })} required />
            <select className="sb-input text-xs" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}>
              {['kg', 'L', 'pcs', 'packs', 'g'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="number" className="sb-input text-xs" placeholder="Min Threshold" value={itemForm.minThreshold} onChange={(e) => setItemForm({ ...itemForm, minThreshold: Number(e.target.value) })} />
            <input type="number" className="sb-input text-xs" placeholder="Cost / Unit (₹)" value={itemForm.costPerUnit} onChange={(e) => setItemForm({ ...itemForm, costPerUnit: Number(e.target.value) })} />
            <input type="date" className="sb-input text-xs" value={itemForm.expiryDate} onChange={(e) => setItemForm({ ...itemForm, expiryDate: e.target.value })} />
          </div>
          <select className="sb-input text-xs" value={itemForm.supplier} onChange={(e) => setItemForm({ ...itemForm, supplier: e.target.value })}>
            <option value="">Select Supplier</option>
            {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Add Ingredient
          </button>
        </form>
      </Modal>

      {/* Add Supplier Modal */}
      <Modal open={newSupplierOpen} onClose={() => setNewSupplierOpen(false)} title="Add New Supplier">
        <form onSubmit={handleAddSupplier} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="sb-input text-xs" placeholder="Supplier Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} required />
            <input className="sb-input text-xs" placeholder="Company" value={supForm.company} onChange={(e) => setSupForm({ ...supForm, company: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="sb-input text-xs" placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} />
            <input className="sb-input text-xs" placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} required />
          </div>
          <input type="email" className="sb-input text-xs" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} />
          <input className="sb-input text-xs" placeholder="Categories (comma separated)" value={supForm.categories} onChange={(e) => setSupForm({ ...supForm, categories: e.target.value })} />
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Save Supplier
          </button>
        </form>
      </Modal>
    </div>
  );
}
