import React, { useEffect, useState, useCallback } from 'react';
import { BarChart3, Leaf, TrendingUp, Info, Plus, Clock } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatCard, LoadingState, ErrorState, Modal } from '../components/UI';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const canRecord = ['admin', 'kitchen'].includes(user?.role);

  const [waste, setWaste] = useState({ dailySeries: [], mealBreakdown: [], records: [] });
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    mealType: 'Lunch',
    plannedQuantity: 900,
    preparedQuantity: 910,
    bookedCount: 870,
    collectedQuantity: 850,
    reason: 'End-of-service surplus',
  });

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [wRes, pRes] = await Promise.all([
        api.get('/analytics/waste?days=7'),
        api.get('/analytics/demand-prediction'),
      ]);
      setWaste(wRes.data);
      setPrediction(pRes.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const recordWaste = async (e) => {
    e.preventDefault();
    try {
      await api.post('/analytics/waste', form);
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  if (loading) return <LoadingState label="Computing demand estimates & wastage reports..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const totalPrepared = waste.dailySeries.reduce((s, d) => s + d.prepared, 0);
  const totalCollected = waste.dailySeries.reduce((s, d) => s + d.collected, 0);
  const totalWastedKg = waste.dailySeries.reduce((s, d) => s + d.wastedKg, 0).toFixed(1);
  const totalCostLoss = waste.dailySeries.reduce((s, d) => s + d.costLoss, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Sustainability & Planning"
        title="Demand Forecast & Wastage Analytics"
        subtitle="Compare planned food prep against actual consumption and plan kitchen quantities using transparent historical statistics."
        action={
          canRecord && (
            <button onClick={() => setModalOpen(true)} className="sb-gradient-btn rounded-2xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="h-4 w-4" /> Log Daily Waste
            </button>
          )
        }
      />

      {/* Transparent Statistical Methodology Notice */}
      {prediction?.methodology && (
        <div className="rounded-2xl border border-[#D2C3EB] bg-gradient-to-r from-[#F5F0FC] to-[#FDF0F4] p-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5A418C] shadow-xs">
            <Info className="h-4 w-4" />
          </div>
          <div className="text-xs text-[#353044]">
            <p className="font-bold">
              {prediction.methodology.label}
              <span className="ml-2 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#7A5EB0] border border-[#E6DDF5]">
                ML Model Not Active Yet
              </span>
            </p>
            <p className="mt-1 text-[#6E6682]">{prediction.methodology.description}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Meals Prepared (7d)" value={totalPrepared.toLocaleString()} subtitle="Across all sessions" icon={BarChart3} tone="lavender" />
        <StatCard title="Meals Collected (7d)" value={totalCollected.toLocaleString()} subtitle={`${totalPrepared ? Math.round((totalCollected / totalPrepared) * 100) : 0}% efficiency`} icon={TrendingUp} tone="mint" />
        <StatCard title="Estimated Waste" value={`${totalWastedKg} kg`} subtitle={`${Math.max(0, totalPrepared - totalCollected)} leftover meals`} icon={Leaf} tone="peach" />
        <StatCard title="Est. Cost Loss" value={`₹${totalCostLoss.toLocaleString()}`} subtitle="7-day preventable spend" icon={Leaf} tone="pink" />
      </div>

      {/* Statistical Forecast Table */}
      <div className="sb-card p-6">
        <h2 className="font-display text-lg font-bold text-[#353044] mb-1">Recommended Kitchen Prep Estimates</h2>
        <p className="text-xs text-[#6E6682] mb-4">Historical weighted moving average blended with confirmed hostel mess bookings (+4% safety buffer).</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#ECE5F5] text-[#5A418C]">
                <th className="py-2.5 pr-4">Meal</th>
                <th className="py-2.5 pr-4">Avg Prepared</th>
                <th className="py-2.5 pr-4">Avg Collected</th>
                <th className="py-2.5 pr-4">Attendance %</th>
                <th className="py-2.5 pr-4">Confirmed Today</th>
                <th className="py-2.5 pr-4">Statistical Est.</th>
                <th className="py-2.5 pr-4">Recommended Prep</th>
                <th className="py-2.5">Potential Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECF9]">
              {(prediction?.forecasts || []).map((f) => (
                <tr key={f.mealType}>
                  <td className="py-3 pr-4 font-bold text-[#353044]">{f.mealType}</td>
                  <td className="py-3 pr-4">{f.avgPrepared}</td>
                  <td className="py-3 pr-4">{f.avgCollected}</td>
                  <td className="py-3 pr-4">{f.avgAttendanceRatio}%</td>
                  <td className="py-3 pr-4 font-semibold text-[#5A418C]">{f.confirmedToday}</td>
                  <td className="py-3 pr-4 font-bold text-[#353044]">{f.statisticalEstimate}</td>
                  <td className="py-3 pr-4">
                    <span className="rounded-xl bg-[#E6DDF5] px-2.5 py-1 font-bold text-[#353044]">
                      {f.recommendedPrep} meals
                    </span>
                  </td>
                  <td className="py-3 font-semibold text-[#246A4D]">{f.potentialSavingsMeals} meals/day</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="sb-card p-6">
          <h2 className="font-display text-lg font-bold text-[#353044] mb-4">Daily Waste Breakdown by Meal Type (kg)</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waste.mealBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9F7" />
                <XAxis dataKey="mealType" tick={{ fontSize: 11, fill: '#6E6682' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6E6682' }} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #E6DDF5' }} />
                <Legend />
                <Bar dataKey="prepared" name="Prepared" fill="#B9A5DC" radius={[8, 8, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#88C9AA" radius={[8, 8, 0, 0]} />
                <Bar dataKey="remaining" name="Remaining" fill="#E8A6BD" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sb-card p-6">
          <h2 className="font-display text-lg font-bold text-[#353044] mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#7A5EB0]" /> Peak Food Court Demand Slots
          </h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={prediction?.peakHours || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9F7" />
                <XAxis dataKey="slot" tick={{ fontSize: 11, fill: '#6E6682' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6E6682' }} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #E6DDF5' }} />
                <Line type="monotone" dataKey="orders" name="Orders" stroke="#7A5EB0" strokeWidth={3} dot={{ r: 5, fill: '#F7DCE5', stroke: '#7A5EB0', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Record Waste Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Daily Food Preparation & Waste">
        <form onSubmit={recordWaste} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="date" className="sb-input text-xs" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            <select className="sb-input text-xs" value={form.mealType} onChange={(e) => setForm({ ...form, mealType: e.target.value })}>
              {['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="number" className="sb-input text-xs" placeholder="Prepared" value={form.preparedQuantity} onChange={(e) => setForm({ ...form, preparedQuantity: Number(e.target.value) })} />
            <input type="number" className="sb-input text-xs" placeholder="Booked" value={form.bookedCount} onChange={(e) => setForm({ ...form, bookedCount: Number(e.target.value) })} />
            <input type="number" className="sb-input text-xs" placeholder="Collected" value={form.collectedQuantity} onChange={(e) => setForm({ ...form, collectedQuantity: Number(e.target.value) })} />
          </div>
          <input className="sb-input text-xs" placeholder="Reason for surplus (optional)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer">
            Save Waste Record
          </button>
        </form>
      </Modal>
    </div>
  );
}
