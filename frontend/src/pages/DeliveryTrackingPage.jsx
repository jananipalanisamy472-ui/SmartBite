import React, { useEffect, useState, useCallback } from 'react';
import {
  Truck,
  Clock,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Building2,
  PackageCheck,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { PageHeader, StatusBadge, LoadingState, ErrorState, EmptyState, Modal } from '../components/UI';

const STEPS = ['Assigned', 'Picked Up', 'On the Way', 'Delivered'];

export default function DeliveryTrackingPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const canUpdate = ['admin', 'kitchen', 'delivery'].includes(user?.role);

  const [deliveries, setDeliveries] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [riders, setRiders] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [delayModal, setDelayModal] = useState(null);
  const [delayReason, setDelayReason] = useState('');
  const [delayEta, setDelayEta] = useState(20);

  const [newBatchOpen, setNewBatchOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({
    hostel: '',
    mealType: 'Lunch',
    batchCount: 180,
    assignedTo: '',
    etaMinutes: 15,
    routeCheckpoint: 'Central Kitchen Gate',
  });

  const loadData = useCallback(async () => {
    setError('');
    try {
      const dRes = await api.get(`/deliveries${filter !== 'All' ? `?status=${encodeURIComponent(filter)}` : ''}`);
      setDeliveries(dRes.data.data || []);

      if (canUpdate) {
        const [hRes, rRes] = await Promise.all([
          api.get('/hostels'),
          api.get('/auth/users?role=delivery').catch(() => ({ data: { data: [] } })),
        ]);
        setHostels(hRes.data.data || []);
        setRiders(rRes.data.data || []);
        if (hRes.data.data?.[0]) {
          setBatchForm((prev) => ({ ...prev, hostel: prev.hostel || hRes.data.data[0]._id }));
        }
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [filter, canUpdate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('delivery:updated', refresh);
    return () => socket.off('delivery:updated', refresh);
  }, [socket, loadData]);

  const updateStatus = async (id, payload) => {
    try {
      await api.patch(`/deliveries/${id}`, payload);
      setDelayModal(null);
      setDelayReason('');
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const createBatch = async (e) => {
    e.preventDefault();
    try {
      await api.post('/deliveries', {
        ...batchForm,
        deliveryType: 'Hostel Mess Batch',
        assignedTo: batchForm.assignedTo || undefined,
      });
      setNewBatchOpen(false);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Real-Time Dispatch"
        title={user?.role === 'delivery' ? 'Delivery Dispatch Board' : 'Delivery Tracking'}
        subtitle="Track hostel-wise mess batches and food court deliveries with live ETA updates and delay alerts."
        action={
          <>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Assigned', 'On the Way', 'Delayed', 'Delivered'].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filter === st ? 'bg-[#7A5EB0] text-white' : 'bg-white border border-[#ECE5F5] text-[#6E6682]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            {['admin', 'kitchen'].includes(user?.role) && (
              <button
                onClick={() => setNewBatchOpen(true)}
                className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Dispatch Mess Batch
              </button>
            )}
          </>
        }
      />

      {loading ? (
        <LoadingState label="Tracking live campus deliveries..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : deliveries.length === 0 ? (
        <EmptyState icon={Truck} title="No deliveries match this filter" description="Switch status filters or dispatch a new hostel mess batch." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {deliveries.map((d) => {
            const stepIdx = d.status === 'Delayed' ? 2 : Math.max(0, STEPS.indexOf(d.status));
            return (
              <div
                key={d._id}
                className={`sb-card p-6 space-y-4 ${d.status === 'Delayed' ? 'border-[#EABFCF] bg-[#FFF8FA]' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        d.status === 'Delayed'
                          ? 'bg-[#F7DCE5] text-[#9E3859]'
                          : d.status === 'Delivered'
                            ? 'bg-[#DDF1E6] text-[#246A4D]'
                            : 'bg-[#E6DDF5] text-[#5A418C]'
                      }`}
                    >
                      {d.status === 'Delayed' ? (
                        <AlertTriangle className="h-5 w-5" />
                      ) : d.status === 'Delivered' ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Truck className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#353044]">
                        {d.hostel?.name || 'Campus Hostel'}
                      </h3>
                      <p className="text-xs text-[#6E6682]">
                        {d.deliveryType}
                        {d.mealType ? ` • ${d.mealType}` : ''}
                        {d.order?.tokenNumber ? ` • Token #${d.order.tokenNumber}` : ''}
                        {` • ${d.batchCount} ${d.deliveryType === 'Hostel Mess Batch' ? 'meals' : 'items'}`}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={d.status} />
                </div>

                {/* Route Stepper */}
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const done = idx <= stepIdx;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            d.status === 'Delayed' && idx === 2
                              ? 'bg-[#C96B8C]'
                              : done
                                ? 'bg-gradient-to-r from-[#8B6EC2] to-[#B87AA4]'
                                : 'bg-[#EFE9F7]'
                          }`}
                        />
                        <p className={`text-[10px] font-semibold ${done ? 'text-[#353044]' : 'text-[#A097B3]'}`}>
                          {step}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs rounded-2xl bg-[#FFFDF9] border border-[#ECE5F5] p-3">
                  <div className="flex items-center gap-1.5 text-[#6E6682]">
                    <Clock className="h-3.5 w-3.5 text-[#7A5EB0]" />
                    <span>
                      ETA: <strong className="text-[#353044]">{d.status === 'Delivered' ? 'Arrived' : `${d.etaMinutes}m`}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#6E6682] truncate">
                    <Building2 className="h-3.5 w-3.5 text-[#7A5EB0]" />
                    <span className="truncate">{d.assignedTo?.name || 'Unassigned'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#6E6682] col-span-2 sm:col-span-1 truncate">
                    <MapPin className="h-3.5 w-3.5 text-[#7A5EB0] shrink-0" />
                    <span className="truncate">{d.routeCheckpoint || 'En route'}</span>
                  </div>
                </div>

                {d.delayReason && d.status === 'Delayed' && (
                  <p className="rounded-xl bg-[#F7DCE5]/70 px-3 py-2 text-xs text-[#9E3859] font-medium">
                    <strong>Delay Note:</strong> {d.delayReason}
                  </p>
                )}

                {canUpdate && d.status !== 'Delivered' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1EBF8]">
                    {d.status === 'Assigned' && (
                      <button
                        onClick={() => updateStatus(d._id, { status: 'Picked Up', routeCheckpoint: 'Leaving Central Kitchen' })}
                        className="rounded-xl bg-[#E6DDF5] px-3.5 py-2 text-xs font-bold text-[#353044] hover:bg-[#D5C5EF] cursor-pointer"
                      >
                        Mark Picked Up
                      </button>
                    )}
                    {['Assigned', 'Picked Up', 'Delayed'].includes(d.status) && (
                      <button
                        onClick={() => updateStatus(d._id, { status: 'On the Way', routeCheckpoint: `Heading to ${d.hostel?.name}` })}
                        className="rounded-xl bg-[#E6DDF5] px-3.5 py-2 text-xs font-bold text-[#5A418C] hover:bg-[#D5C5EF] cursor-pointer"
                      >
                        On the Way
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setDelayModal(d);
                        setDelayEta(d.etaMinutes + 10);
                      }}
                      className="rounded-xl bg-[#FDF0F4] border border-[#EABFCF] px-3.5 py-2 text-xs font-bold text-[#9E3859] hover:bg-[#F7DCE5] cursor-pointer"
                    >
                      Report Delay
                    </button>
                    <button
                      onClick={() => updateStatus(d._id, { status: 'Delivered', etaMinutes: 0, routeCheckpoint: `${d.hostel?.name} Drop Point` })}
                      className="ml-auto rounded-xl bg-[#DDF1E6] border border-[#BEE2CE] px-3.5 py-2 text-xs font-bold text-[#246A4D] hover:bg-[#CAE8D7] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <PackageCheck className="h-3.5 w-3.5" /> Confirm Delivered
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delay Modal */}
      <Modal
        open={Boolean(delayModal)}
        onClose={() => setDelayModal(null)}
        title="Report Delivery Delay"
        subtitle={`This sends an instant alert to admins and students at ${delayModal?.hostel?.name}.`}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-[#5A418C] block mb-1">Updated ETA (minutes)</label>
            <input type="number" className="sb-input" value={delayEta} onChange={(e) => setDelayEta(Number(e.target.value))} min={1} />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5A418C] block mb-1">Reason for delay</label>
            <textarea
              className="sb-input min-h-[90px]"
              placeholder="Extra batch preparation, rain, campus traffic..."
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
            />
          </div>
          <button
            onClick={() =>
              updateStatus(delayModal._id, {
                status: 'Delayed',
                etaMinutes: delayEta,
                delayReason: delayReason || 'Temporary dispatch delay',
              })
            }
            className="w-full rounded-2xl bg-[#9E3859] py-3 text-xs font-bold text-white cursor-pointer"
          >
            Send Delay Alert
          </button>
        </div>
      </Modal>

      {/* New Hostel Mess Batch Modal */}
      <Modal
        open={newBatchOpen}
        onClose={() => setNewBatchOpen(false)}
        title="Dispatch Hostel Mess Batch"
        subtitle="Assign a delivery rider for bulk hostel meal transport."
      >
        <form onSubmit={createBatch} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">Hostel</label>
              <select
                className="sb-input text-xs"
                value={batchForm.hostel}
                onChange={(e) => setBatchForm({ ...batchForm, hostel: e.target.value })}
                required
              >
                {hostels.map((h) => (
                  <option key={h._id} value={h._id}>{h.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">Meal Type</label>
              <select
                className="sb-input text-xs"
                value={batchForm.mealType}
                onChange={(e) => setBatchForm({ ...batchForm, mealType: e.target.value })}
              >
                {['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">Meal Count</label>
              <input
                type="number"
                className="sb-input text-xs"
                value={batchForm.batchCount}
                onChange={(e) => setBatchForm({ ...batchForm, batchCount: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-1">ETA (mins)</label>
              <input
                type="number"
                className="sb-input text-xs"
                value={batchForm.etaMinutes}
                onChange={(e) => setBatchForm({ ...batchForm, etaMinutes: Number(e.target.value) })}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#5A418C] block mb-1">Assign Rider</label>
            <select
              className="sb-input text-xs"
              value={batchForm.assignedTo}
              onChange={(e) => setBatchForm({ ...batchForm, assignedTo: e.target.value })}
            >
              <option value="">Auto / Unassigned</option>
              {riders.map((r) => (
                <option key={r._id} value={r._id}>{r.name} ({r.vehicleNumber || 'Campus EV'})</option>
              ))}
            </select>
          </div>
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Create Dispatch
          </button>
        </form>
      </Modal>
    </div>
  );
}
