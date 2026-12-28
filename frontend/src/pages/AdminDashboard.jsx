import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  CalendarCheck2,
  ShoppingBag,
  UtensilsCrossed,
  AlertTriangle,
  Trash2,
  Plus,
  Download,
  Building2,
  Store,
  TrendingUp,
  Edit3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import api, { getApiError } from '../services/api';
import { PageHeader, StatCard, StatusBadge, LoadingState, ErrorState, Modal } from '../components/UI';

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview'); // overview | menu | hostels | users
  const [stats, setStats] = useState(null);
  const [counterTrend, setCounterTrend] = useState([]);
  const [wasteSeries, setWasteSeries] = useState([]);
  const [menu, setMenu] = useState([]);
  const [counters, setCounters] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [menuModal, setMenuModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [menuForm, setMenuForm] = useState({
    name: '',
    description: '',
    counter: '',
    category: 'South Indian',
    mealType: ['Lunch'],
    price: 70,
    stockRemaining: 30,
    status: 'Available',
    isVeg: true,
    isSpecial: false,
    image: '',
  });

  const [hostelModal, setHostelModal] = useState(false);
  const [hostelForm, setHostelForm] = useState({
    name: '',
    code: '',
    type: 'boys',
    totalRooms: 100,
    capacity: 250,
    buildingBlock: '',
    deliveryDistanceMins: 10,
  });

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [ovRes, trRes, wRes, mRes, cRes, hRes, uRes] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/orders-trend'),
        api.get('/analytics/waste?days=7'),
        api.get('/foodcourt/menu'),
        api.get('/foodcourt/counters'),
        api.get('/hostels'),
        api.get('/auth/users'),
      ]);
      setStats(ovRes.data.data);
      setCounterTrend(trRes.data.byCounter || []);
      setWasteSeries(wRes.data.dailySeries || []);
      setMenu(mRes.data.data || []);
      setCounters(cRes.data.data || []);
      setHostels(hRes.data.data || []);
      setUsers(uRes.data.data || []);
      if (cRes.data.data?.[0]) {
        setMenuForm((prev) => ({ ...prev, counter: prev.counter || cRes.data.data[0]._id }));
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

  const openEditMenu = (item) => {
    setEditingItem(item);
    setMenuForm({
      name: item.name,
      description: item.description,
      counter: item.counter?._id || item.counter,
      category: item.category,
      mealType: item.mealType || ['Lunch'],
      price: item.price,
      stockRemaining: item.stockRemaining,
      status: item.status,
      isVeg: item.isVeg,
      isSpecial: item.isSpecial,
      image: item.image || '',
    });
    setMenuModal(true);
  };

  const saveMenu = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await api.patch(`/foodcourt/menu/${editingItem._id}`, menuForm);
      } else {
        await api.post('/foodcourt/menu', menuForm);
      }
      setMenuModal(false);
      setEditingItem(null);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const deleteMenu = async (id) => {
    if (!window.confirm('Delete this menu item?')) return;
    await api.delete(`/foodcourt/menu/${id}`);
    loadData();
  };

  const saveHostel = async (e) => {
    e.preventDefault();
    await api.post('/hostels', hostelForm);
    setHostelModal(false);
    loadData();
  };

  const toggleUserActive = async (u) => {
    await api.patch(`/auth/users/${u._id}`, { active: !u.active });
    loadData();
  };

  const exportReport = () => {
    const report = { generatedAt: new Date().toISOString(), overview: stats, counterPerformance: counterTrend, wasteTrend: wasteSeries };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartbite-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Aggregating live campus analytics..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Campus Operations Console"
        title="Admin Dashboard"
        subtitle="Real-time metrics computed directly from MongoDB — manage menu items, hostels, counters, users, and downloadable reports."
        action={
          <>
            <button
              onClick={exportReport}
              className="rounded-2xl border border-[#E6DDF5] bg-white px-4 py-2 text-xs font-bold text-[#5A418C] hover:bg-[#F3EEFC] transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-4 w-4" /> Export Report
            </button>
            <button
              onClick={() => {
                setEditingItem(null);
                setMenuModal(true);
              }}
              className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Menu Item
            </button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'overview', label: 'Analytics Overview' },
          { key: 'menu', label: `Menu Items (${menu.length})` },
          { key: 'hostels', label: `Hostels & Counters (${hostels.length + counters.length})` },
          { key: 'users', label: `Users (${users.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-2xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === t.key
                ? 'bg-gradient-to-r from-[#E6DDF5] to-[#F7DCE5] text-[#353044] border border-[#D2C3EB] shadow-xs'
                : 'bg-white border border-[#ECE5F5] text-[#6E6682] hover:bg-[#F8F4FD]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Registered Students" value={stats.totalStudents} subtitle={`${stats.totalHostels} active hostels`} icon={Users} tone="lavender" />
            <StatCard title="Today's Meal Bookings" value={stats.todayBookings} subtitle="Hostel mess confirmed" icon={CalendarCheck2} tone="mint" />
            <StatCard title="Food Court Orders" value={stats.totalOrders} subtitle={`${stats.pendingOrders} pending • ₹${stats.totalRevenue}`} icon={ShoppingBag} tone="peach" />
            <StatCard title="Inventory Alerts" value={stats.lowStockCount} subtitle={`${stats.expiringSoonCount} expiring soon`} icon={AlertTriangle} tone="pink" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Demand vs Consumption Area Chart */}
            <div className="xl:col-span-7 sb-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#353044]">7-Day Prepared vs Collected Meals</h2>
                  <p className="text-xs text-[#6E6682]">
                    Wastage Rate: <strong className="text-[#9E3859]">{stats.waste7d.wastageRatePercent}%</strong> ({stats.waste7d.totalWastedKg} kg / ₹{stats.waste7d.totalCostLoss} est. loss)
                  </p>
                </div>
                <TrendingUp className="h-5 w-5 text-[#7A5EB0]" />
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={wasteSeries}>
                    <defs>
                      <linearGradient id="lavFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9A7FCE" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#9A7FCE" stopOpacity={0.04} />
                      </linearGradient>
                      <linearGradient id="mintFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5AA984" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#5AA984" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9F7" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6E6682' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6E6682' }} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #E6DDF5' }} />
                    <Area type="monotone" dataKey="prepared" name="Prepared" stroke="#7A5EB0" strokeWidth={2.5} fill="url(#lavFill)" />
                    <Area type="monotone" dataKey="collected" name="Collected" stroke="#3D8E6B" strokeWidth={2.5} fill="url(#mintFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Counter Revenue Bar Chart */}
            <div className="xl:col-span-5 sb-card p-6">
              <div className="mb-4">
                <h2 className="font-display text-lg font-bold text-[#353044]">Revenue by Food Counter</h2>
                <p className="text-xs text-[#6E6682]">{stats.availableMenuItems} available now • {stats.limitedMenuItems} limited stock • {stats.soldOutMenuItems} unavailable</p>
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={counterTrend} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9F7" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#6E6682' }} />
                    <YAxis dataKey="counter" type="category" width={110} tick={{ fontSize: 11, fill: '#353044' }} />
                    <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #E6DDF5' }} />
                    <Bar dataKey="revenue" name="Revenue (₹)" fill="#B9A5DC" radius={[0, 10, 10, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'menu' && (
        <div className="sb-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F4FD] border-b border-[#ECE5F5] text-[#5A418C]">
                <tr>
                  <th className="p-4">Dish</th>
                  <th className="p-4">Counter</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECF9]">
                {menu.map((item) => (
                  <tr key={item._id} className="hover:bg-[#FDFBFE]">
                    <td className="p-4 font-bold text-[#353044]">{item.name}</td>
                    <td className="p-4 text-[#6E6682]">{item.counter?.name}</td>
                    <td className="p-4 text-[#6E6682]">{item.category}</td>
                    <td className="p-4 font-bold text-[#5A418C]">₹{item.price}</td>
                    <td className="p-4">{item.stockRemaining}</td>
                    <td className="p-4"><StatusBadge status={item.status} /></td>
                    <td className="p-4 text-right">
                      <button onClick={() => openEditMenu(item)} className="rounded-xl p-1.5 text-[#5A418C] hover:bg-[#F3EEFC] cursor-pointer mr-1">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => deleteMenu(item._id)} className="rounded-xl p-1.5 text-[#9E3859] hover:bg-[#FDF0F4] cursor-pointer">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'hostels' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={() => setHostelModal(true)} className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="h-4 w-4" /> Add Hostel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {hostels.map((h) => (
              <div key={h._id} className="sb-card p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#5A418C]">
                  <Building2 className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase">{h.code}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#353044]">{h.name}</h3>
                <p className="text-xs text-[#6E6682]">{h.buildingBlock} • {h.type}</p>
                <p className="text-xs font-semibold text-[#353044] pt-2 border-t border-[#F1EBF8]">
                  {h.studentCount} / {h.capacity} residents • {h.deliveryDistanceMins}m delivery
                </p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {counters.map((c) => (
              <div key={c._id} className="sb-card p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#9E3859]">
                  <Store className="h-4 w-4" />
                  <span className="text-xs font-bold">{c.cuisineType}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#353044]">{c.name}</h3>
                <p className="text-xs text-[#6E6682]">{c.location}</p>
                <div className="pt-2 border-t border-[#F1EBF8] flex items-center justify-between">
                  <StatusBadge status={c.crowdLevel} />
                  <span className="text-xs font-bold text-[#5A418C]">Token #{c.currentToken}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="sb-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F4FD] border-b border-[#ECE5F5] text-[#5A418C]">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Hostel / Counter</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECF9]">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="p-4 font-bold text-[#353044]">{u.name}</td>
                    <td className="p-4 text-[#6E6682]">{u.email}</td>
                    <td className="p-4 uppercase text-[10px] font-bold text-[#5A418C]">{u.role}</td>
                    <td className="p-4 text-[#6E6682]">{u.hostel?.name || u.counter?.name || '—'}</td>
                    <td className="p-4"><StatusBadge status={u.active ? 'Active' : 'Inactive'} /></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="rounded-xl border border-[#E6DDF5] bg-white px-3 py-1 text-[11px] font-bold text-[#5A418C] hover:bg-[#F3EEFC] cursor-pointer"
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Menu Modal */}
      <Modal open={menuModal} onClose={() => setMenuModal(false)} title={editingItem ? 'Edit Menu Item' : 'Add Menu Item'}>
        <form onSubmit={saveMenu} className="space-y-3">
          <input className="sb-input text-xs" placeholder="Dish Name" value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })} required />
          <textarea className="sb-input text-xs" placeholder="Short appetizing description" value={menuForm.description} onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className="sb-input text-xs" value={menuForm.counter} onChange={(e) => setMenuForm({ ...menuForm, counter: e.target.value })} required>
              {counters.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select className="sb-input text-xs" value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}>
              {['South Indian', 'North Indian', 'Fast Food', 'Beverages', 'Bakery', 'Healthy', 'Combos', 'Desserts'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="number" className="sb-input text-xs" placeholder="Price ₹" value={menuForm.price} onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })} required />
            <input type="number" className="sb-input text-xs" placeholder="Stock" value={menuForm.stockRemaining} onChange={(e) => setMenuForm({ ...menuForm, stockRemaining: Number(e.target.value) })} />
            <select className="sb-input text-xs" value={menuForm.status} onChange={(e) => setMenuForm({ ...menuForm, status: e.target.value })}>
              <option value="Available">Available Now</option>
              <option value="Limited">Limited Stock</option>
              <option value="Sold Out">Currently Unavailable</option>
            </select>
          </div>
          <input className="sb-input text-xs" placeholder="Image URL (optional)" value={menuForm.image} onChange={(e) => setMenuForm({ ...menuForm, image: e.target.value })} />
          <div className="flex gap-4 text-xs font-semibold text-[#5A418C]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={menuForm.isVeg} onChange={(e) => setMenuForm({ ...menuForm, isVeg: e.target.checked })} /> Vegetarian</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={menuForm.isSpecial} onChange={(e) => setMenuForm({ ...menuForm, isSpecial: e.target.checked })} /> Chef’s Special</label>
          </div>
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            {editingItem ? 'Save Changes' : 'Create Menu Item'}
          </button>
        </form>
      </Modal>

      {/* Hostel Modal */}
      <Modal open={hostelModal} onClose={() => setHostelModal(false)} title="Add Campus Hostel">
        <form onSubmit={saveHostel} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="sb-input text-xs" placeholder="Hostel Name" value={hostelForm.name} onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })} required />
            <input className="sb-input text-xs uppercase" placeholder="Code (e.g. H-OAK)" value={hostelForm.code} onChange={(e) => setHostelForm({ ...hostelForm, code: e.target.value })} required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select className="sb-input text-xs" value={hostelForm.type} onChange={(e) => setHostelForm({ ...hostelForm, type: e.target.value })}>
              <option value="boys">Boys</option>
              <option value="girls">Girls</option>
              <option value="co-ed">Co-ed</option>
            </select>
            <input type="number" className="sb-input text-xs" placeholder="Capacity" value={hostelForm.capacity} onChange={(e) => setHostelForm({ ...hostelForm, capacity: Number(e.target.value) })} />
            <input type="number" className="sb-input text-xs" placeholder="Delivery mins" value={hostelForm.deliveryDistanceMins} onChange={(e) => setHostelForm({ ...hostelForm, deliveryDistanceMins: Number(e.target.value) })} />
          </div>
          <input className="sb-input text-xs" placeholder="Building Block" value={hostelForm.buildingBlock} onChange={(e) => setHostelForm({ ...hostelForm, buildingBlock: e.target.value })} />
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Save Hostel
          </button>
        </form>
      </Modal>
    </div>
  );
}
