import React, { useEffect, useState, useCallback } from 'react';
import { ChefHat, AlertTriangle, Clock, CheckCircle2, PackageCheck, Flame, ArrowRight } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { PageHeader, StatCard, StatusBadge, LoadingState, ErrorState, EmptyState } from '../components/UI';

const COLUMNS = [
  { key: 'Pending', title: 'Incoming / Pending', next: 'Preparing', nextLabel: 'Start Preparing', tone: 'border-[#F0CBB0] bg-[#FEF7F2]' },
  { key: 'Preparing', title: 'Cooking Now', next: 'Packed', nextLabel: 'Mark Packed', tone: 'border-[#D2C3EB] bg-[#F6F1FC]' },
  { key: 'Packed', title: 'Packed', next: 'Ready', nextLabel: 'Ready to Dispatch', tone: 'border-[#EABFCF] bg-[#FDF3F6]' },
  { key: 'Ready', title: 'Ready / Pickup', next: 'Delivered', nextLabel: 'Mark Handed Over', tone: 'border-[#BEE2CE] bg-[#F1FAF5]' },
];

export default function KitchenPage() {
  const { socket } = useSocket();
  const [orders, setOrders] = useState([]);
  const [shortages, setShortages] = useState([]);
  const [menuAlerts, setMenuAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [oRes, invRes, mRes] = await Promise.all([
        api.get('/orders'),
        api.get('/inventory').catch(() => ({ data: { data: [] } })),
        api.get('/foodcourt/menu'),
      ]);
      setOrders(oRes.data.data || []);
      setShortages((invRes.data.data || []).filter((i) => ['Low Stock', 'Critical', 'Expired'].includes(i.status)));
      setMenuAlerts((mRes.data.data || []).filter((m) => m.status !== 'Available'));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('order:new', refresh);
    socket.on('order:updated', refresh);
    socket.on('inventory:updated', refresh);
    return () => {
      socket.off('order:new', refresh);
      socket.off('order:updated', refresh);
      socket.off('inventory:updated', refresh);
    };
  }, [socket, loadData]);

  const advanceOrder = async (order, nextStatus) => {
    try {
      await api.patch(`/orders/${order._id}/status`, { status: nextStatus });
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  if (loading) return <LoadingState label="Syncing live kitchen display board..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const prepCount = orders.filter((o) => o.status === 'Preparing').length;
  const packedCount = orders.filter((o) => o.status === 'Packed').length;
  const totalUnits = orders
    .filter((o) => ['Pending', 'Confirmed', 'Preparing', 'Packed'].includes(o.status))
    .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Kitchen Display System"
        title="Kitchen Management"
        subtitle="Manage incoming orders, track preparation quantities, monitor shortages, and dispatch ready batches smoothly."
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Pending Queue" value={pendingCount} subtitle="Awaiting prep start" icon={Clock} tone="peach" />
        <StatCard title="Cooking Now" value={prepCount} subtitle={`${totalUnits} dish units active`} icon={Flame} tone="lavender" />
        <StatCard title="Packed & Ready" value={packedCount + orders.filter((o) => o.status === 'Ready').length} subtitle="Ready for pickup / rider" icon={PackageCheck} tone="mint" />
        <StatCard title="Shortage Alerts" value={shortages.length + menuAlerts.length} subtitle={`${shortages.length} stock • ${menuAlerts.length} dishes`} icon={AlertTriangle} tone="pink" />
      </div>

      {/* Shortage Alert Banner */}
      {(shortages.length > 0 || menuAlerts.length > 0) && (
        <div className="rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] p-4 flex flex-wrap items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-[#9E3859] shrink-0" />
          <div className="text-xs text-[#9E3859]">
            <strong className="mr-1.5">Active Kitchen Alerts:</strong>
            {shortages.slice(0, 4).map((s) => `${s.name} (${s.quantity} ${s.unit})`).join(' • ')}
            {shortages.length > 0 && menuAlerts.length > 0 && ' | '}
            {menuAlerts.slice(0, 3).map((m) => `${m.name}: ${m.status}`).join(' • ')}
          </div>
        </div>
      )}

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colOrders = orders.filter((o) =>
            col.key === 'Pending' ? ['Pending', 'Confirmed'].includes(o.status) : o.status === col.key
          );
          return (
            <div key={col.key} className={`rounded-3xl border p-4 space-y-3 min-h-[340px] ${col.tone}`}>
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-sm font-bold text-[#353044]">{col.title}</h2>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#5A418C] shadow-xs">
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D6C8ED] bg-white/50 p-6 text-center text-xs text-[#8E86A3]">
                  No orders in this stage
                </div>
              ) : (
                colOrders.map((order) => (
                  <div key={order._id} className="rounded-2xl bg-white border border-[#ECE5F5] p-3.5 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-extrabold text-[#5A418C]">
                        #{order.tokenNumber}
                      </span>
                      <span className="text-[10px] font-semibold text-[#6E6682]">{order.orderType}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#353044]">{order.counter?.name}</p>
                    <ul className="space-y-1 border-y border-[#F3EEFC] py-2">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-xs text-[#353044]">
                          <span className="truncate pr-2">{item.name}</span>
                          <span className="font-bold text-[#5A418C] shrink-0">×{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between text-[10px] text-[#6E6682]">
                      <span>{order.student?.name}</span>
                      <StatusBadge status={order.status} className="text-[9px] px-2 py-0" />
                    </div>
                    <button
                      onClick={() => advanceOrder(order, col.next)}
                      className="w-full rounded-xl bg-[#E6DDF5] hover:bg-[#7A5EB0] hover:text-white py-2 text-xs font-bold text-[#353044] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {col.nextLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
