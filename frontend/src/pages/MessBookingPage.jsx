import React, { useEffect, useState, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarCheck2,
  Clock,
  QrCode,
  AlertCircle,
  CheckCircle2,
  ScanLine,
  XCircle,
  Sparkles,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { PageHeader, StatusBadge, LoadingState, ErrorState, Modal } from '../components/UI';

export default function MessBookingPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const isStaff = ['admin', 'kitchen'].includes(user?.role);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [schedule, setSchedule] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [summary, setSummary] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [qrModal, setQrModal] = useState(null);
  const [emergencyModal, setEmergencyModal] = useState(null);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [scanResult, setScanResult] = useState(null);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const schedRes = await api.get(`/mess/schedule?date=${date}`);
      setSchedule(schedRes.data.data || []);

      if (isStaff) {
        const sumRes = await api.get(`/mess/summary?date=${date}`);
        setSummary(sumRes.data.byHostel || []);
        setAllBookings(sumRes.data.bookings || []);
      } else {
        const bookRes = await api.get(`/mess/my-bookings?date=${date}`);
        setMyBookings(bookRes.data.data || []);
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [date, isStaff]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('mess:updated', refresh);
    return () => socket.off('mess:updated', refresh);
  }, [socket, loadData]);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const handleBook = async (mealType, isEmergency = false, reason = '') => {
    try {
      const { data } = await api.post('/mess/book', {
        date,
        mealType,
        isEmergency,
        emergencyReason: reason,
      });
      showToast(isEmergency ? `Emergency ${mealType} request submitted!` : `${mealType} booked! QR token ready.`);
      setEmergencyModal(null);
      setEmergencyReason('');
      setQrModal(data.data);
      loadData();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleCancel = async (booking) => {
    try {
      await api.patch(`/mess/${booking._id}/cancel`);
      showToast(`${booking.mealType} booking cancelled.`);
      loadData();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleVerifyQR = async (e) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setScanResult(null);
    try {
      const { data } = await api.post('/mess/verify-qr', { qrToken: scanInput.trim() });
      setScanResult({ ok: true, message: data.message, booking: data.data });
      setScanInput('');
      loadData();
    } catch (err) {
      setScanResult({ ok: false, message: getApiError(err) });
    }
  };

  if (loading) return <LoadingState label="Loading hostel mess schedules..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={isStaff ? 'Hostel Attendance & QR Check-in' : 'QR Meal Passes'}
        title={isStaff ? 'Hostel Mess Operations' : 'Hostel Mess Booking'}
        subtitle={
          isStaff
            ? 'Monitor hostel-wise bookings, emergency meal requests, and verify student QR passes at the mess counter.'
            : 'Pre-book daily meals before deadlines to reduce campus food wastage and collect effortlessly via QR code.'
        }
        action={
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="sb-input w-auto text-xs font-semibold"
          />
        }
      />

      {toast && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold border ${
            toast.tone === 'error'
              ? 'bg-[#FDF0F4] text-[#9E3859] border-[#EABFCF]'
              : 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]'
          }`}
        >
          {toast.tone === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}

      {isStaff ? (
        <div className="space-y-6">
          {/* QR Verification Console */}
          <div className="sb-card p-6 sb-gradient-banner">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-[#5A418C]">
                  <ScanLine className="h-3.5 w-3.5" /> Mess Counter QR Verifier
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-[#353044]">Verify Meal Token &amp; Mark Attendance</h2>
                <p className="text-xs text-[#4F4766] mt-1">
                  Enter or scan a student’s QR token (e.g. <code className="bg-white/70 px-1.5 rounded font-mono">SB-LU-DEMO-102</code>).
                </p>
              </div>
              <form onSubmit={handleVerifyQR} className="flex w-full lg:w-auto gap-2">
                <input
                  className="sb-input bg-white/95 font-mono uppercase sm:w-72"
                  placeholder="SB-LU-DEMO-102"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                />
                <button type="submit" className="sb-gradient-btn rounded-2xl px-5 py-2.5 text-xs font-bold whitespace-nowrap cursor-pointer">
                  Verify &amp; Collect
                </button>
              </form>
            </div>
            {scanResult && (
              <div
                className={`mt-4 rounded-2xl p-3.5 text-xs font-semibold flex items-center gap-2.5 ${
                  scanResult.ok
                    ? 'bg-[#DDF1E6] text-[#246A4D] border border-[#BEE2CE]'
                    : 'bg-[#FDF0F4] text-[#9E3859] border border-[#EABFCF]'
                }`}
              >
                {scanResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                <span>
                  {scanResult.message}
                  {scanResult.booking && ` — ${scanResult.booking.student?.name} (${scanResult.booking.hostel?.name}, ${scanResult.booking.mealType})`}
                </span>
              </div>
            )}
          </div>

          {/* Hostel-Wise Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {summary.map((h) => (
              <div key={h.hostelId} className="sb-card p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#353044]">{h.name}</h3>
                    <p className="text-[11px] text-[#6E6682]">{h.code} • {h.studentCount} residents</p>
                  </div>
                  <span className="rounded-xl bg-[#E6DDF5] px-2.5 py-1 text-xs font-bold text-[#5A418C]">
                    {h.totalBooked}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => (
                    <div key={m} className="rounded-xl bg-[#FFFDF9] border border-[#ECE5F5] p-2">
                      <p className="font-bold text-[#353044]">{m}</p>
                      <p className="text-[#6E6682]">
                        {h.meals[m]?.collected || 0}/{ (h.meals[m]?.booked || 0) + (h.meals[m]?.collected || 0) } done
                      </p>
                    </div>
                  ))}
                </div>
                {h.totalEmergency > 0 && (
                  <p className="text-[11px] font-bold text-[#9E3859]">
                    {h.totalEmergency} emergency request{h.totalEmergency > 1 ? 's' : ''}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Recent Booking Log */}
          <div className="sb-card p-6">
            <h2 className="font-display text-lg font-bold text-[#353044] mb-4">Bookings &amp; Attendance ({date})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECE5F5] text-[#6E6682]">
                    <th className="py-2.5 pr-4">QR Token</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Hostel</th>
                    <th className="py-2.5 pr-4">Meal</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECF9]">
                  {allBookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-mono font-bold text-[#5A418C]">{b.qrToken}</td>
                      <td className="py-3 pr-4 font-semibold text-[#353044]">{b.student?.name}</td>
                      <td className="py-3 pr-4 text-[#6E6682]">{b.hostel?.name}</td>
                      <td className="py-3 pr-4">{b.mealType}</td>
                      <td className="py-3 pr-4"><StatusBadge status={b.status} /></td>
                      <td className="py-3 text-[#6E6682]">{b.emergencyReason || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Student View */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {schedule.map((slot) => {
            const booked = myBookings.find((b) => b.mealType === slot.label && b.status !== 'Cancelled');
            return (
              <div key={slot.label} className="sb-card p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EEFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A418C]">
                        <Clock className="h-3 w-3" /> {slot.serveWindow}
                      </span>
                      <h3 className="mt-2 font-display text-xl font-bold text-[#353044]">{slot.label}</h3>
                    </div>
                    {booked ? (
                      <StatusBadge status={booked.status} />
                    ) : slot.pastDeadline ? (
                      <StatusBadge status="Expired" />
                    ) : (
                      <StatusBadge status="Available" />
                    )}
                  </div>

                  <p className="mt-3 text-xs text-[#6E6682] leading-relaxed bg-[#FFFDF9] border border-[#ECE5F5] rounded-2xl p-3">
                    <span className="font-bold text-[#353044] block mb-0.5">Menu Preview</span>
                    {slot.sampleMenu}
                  </p>

                  <p className="mt-2.5 text-[11px] text-[#6E6682]">
                    Booking / cancel deadline:{' '}
                    <strong className="text-[#353044]">{new Date(slot.deadlineAt).toLocaleString()}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#F1EBF8]">
                  {booked ? (
                    <>
                      <button
                        onClick={() => setQrModal(booked)}
                        className="sb-gradient-btn flex-1 rounded-2xl py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <QrCode className="h-4 w-4" /> Show QR Pass
                      </button>
                      {booked.status !== 'Collected' && !slot.pastDeadline && (
                        <button
                          onClick={() => handleCancel(booked)}
                          className="rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] px-4 py-2.5 text-xs font-bold text-[#9E3859] hover:bg-[#F7DCE5] transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  ) : slot.pastDeadline ? (
                    <button
                      onClick={() => setEmergencyModal(slot.label)}
                      className="w-full rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] py-2.5 text-xs font-bold text-[#9E3859] hover:bg-[#F7DCE5] transition cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <AlertCircle className="h-4 w-4" /> Request Emergency {slot.label}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleBook(slot.label)}
                      className="sb-gradient-btn w-full rounded-2xl py-2.5 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <CalendarCheck2 className="h-4 w-4" /> Book {slot.label}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Pass Modal */}
      <Modal
        open={Boolean(qrModal)}
        onClose={() => setQrModal(null)}
        title="Hostel Mess QR Pass"
        subtitle={qrModal ? `${qrModal.mealType} • ${qrModal.date} • ${qrModal.hostel?.name || user?.hostel?.name}` : ''}
      >
        {qrModal && (
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="rounded-3xl bg-white p-5 border-2 border-[#E6DDF5] shadow-sm">
              <QRCodeSVG value={qrModal.qrToken} size={190} fgColor="#353044" bgColor="#FFFFFF" />
            </div>
            <div>
              <p className="font-mono text-lg font-extrabold tracking-wider text-[#5A418C]">{qrModal.qrToken}</p>
              <p className="text-xs text-[#6E6682] mt-1">Show this code at your hostel mess counter to collect your meal.</p>
            </div>
            <StatusBadge status={qrModal.status} />
            <div className="w-full rounded-2xl bg-[#F8F4FD] p-3 text-[11px] text-[#5A418C] flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Scanned once • Prevents double billing &amp; waste
            </div>
          </div>
        )}
      </Modal>

      {/* Emergency Request Modal */}
      <Modal
        open={Boolean(emergencyModal)}
        onClose={() => setEmergencyModal(null)}
        title={`Emergency ${emergencyModal || ''} Request`}
        subtitle="Past deadline? Let the canteen admin know why you need a meal."
      >
        <div className="space-y-4">
          <textarea
            className="sb-input min-h-[100px]"
            placeholder="e.g., Late lab exam, medical rest, delayed campus bus..."
            value={emergencyReason}
            onChange={(e) => setEmergencyReason(e.target.value)}
          />
          <button
            onClick={() => handleBook(emergencyModal, true, emergencyReason)}
            className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold cursor-pointer"
          >
            Submit Emergency Request
          </button>
        </div>
      </Modal>
    </div>
  );
}
