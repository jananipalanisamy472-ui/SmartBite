import React, { useEffect, useState, useCallback } from 'react';
import {
  Star,
  Send,
  Bell,
  CheckCheck,
  Shield,
  MessageSquareHeart,
  CheckCircle2,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusBadge, LoadingState, ErrorState, EmptyState } from '../components/UI';

export function FeedbackPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [list, setList] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('Food Quality');
  const [targetType, setTargetType] = useState('HostelMess');
  const [menuItem, setMenuItem] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [fbRes, mRes] = await Promise.all([api.get('/feedback'), api.get('/foodcourt/menu')]);
      setList(fbRes.data.data || []);
      setMenuItems(mRes.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/feedback', {
        rating,
        category,
        targetType,
        menuItem: targetType === 'MenuItem' && menuItem ? menuItem : undefined,
        isAnonymous,
        comment,
      });
      setComment('');
      setToast('Thank you! Your feedback has been submitted.');
      setTimeout(() => setToast(''), 3500);
      loadData();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const resolve = async (id, status, adminResponse) => {
    await api.patch(`/feedback/${id}`, { status, adminResponse });
    loadData();
  };

  if (loading) return <LoadingState label="Loading feedback & ratings..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Quality & Accountability"
        title={isAdmin ? 'Complaints & Food Reviews' : 'Ratings & Feedback'}
        subtitle={
          isAdmin
            ? 'Review student food ratings and resolve anonymous or direct campus complaints.'
            : 'Rate dishes, share menu wishes, or submit an anonymous complaint to help improve campus dining.'
        }
      />

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#BEE2CE] bg-[#DDF1E6] px-4 py-3 text-xs font-semibold text-[#246A4D]">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {!isAdmin && (
          <form onSubmit={handleSubmit} className="xl:col-span-5 sb-card p-6 space-y-4 h-fit">
            <h2 className="font-display text-lg font-bold text-[#353044]">Share Your Experience</h2>

            <div>
              <label className="text-xs font-bold text-[#5A418C] block mb-2">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`rounded-xl p-2 border transition cursor-pointer ${
                      n <= rating ? 'bg-[#FBE5D6] border-[#F0CBB0] text-[#9A5226]' : 'bg-white border-[#ECE5F5] text-[#C8C0D6]'
                    }`}
                  >
                    <Star className={`h-5 w-5 ${n <= rating ? 'fill-[#E89B62] text-[#E89B62]' : ''}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#5A418C] block mb-1">Category</label>
                <select className="sb-input text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {['Food Quality', 'Delivery Delay', 'Hygiene', 'Menu Request', 'Staff', 'Complaint'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5A418C] block mb-1">About</label>
                <select className="sb-input text-xs" value={targetType} onChange={(e) => setTargetType(e.target.value)}>
                  <option value="HostelMess">Hostel Mess</option>
                  <option value="MenuItem">Specific Dish</option>
                  <option value="FoodCounter">Food Counter</option>
                  <option value="Delivery">Delivery Service</option>
                  <option value="General">General</option>
                </select>
              </div>
            </div>

            {targetType === 'MenuItem' && (
              <select className="sb-input text-xs" value={menuItem} onChange={(e) => setMenuItem(e.target.value)}>
                <option value="">Choose dish...</option>
                {menuItems.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            )}

            <textarea
              className="sb-input min-h-[110px]"
              placeholder="Write honest feedback or describe an issue..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />

            <label className="flex items-center gap-2 text-xs font-semibold text-[#5A418C] cursor-pointer">
              <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
              <Shield className="h-3.5 w-3.5" /> Submit anonymously (identity hidden from staff)
            </label>

            <button type="submit" className="sb-gradient-btn w-full rounded-2xl py-3 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
              <Send className="h-4 w-4" /> Submit Feedback
            </button>
          </form>
        )}

        <div className={`${isAdmin ? 'xl:col-span-12' : 'xl:col-span-7'} space-y-3`}>
          {list.length === 0 ? (
            <EmptyState icon={MessageSquareHeart} title="No feedback entries yet" />
          ) : (
            list.map((f) => (
              <div key={f._id} className="sb-card p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F3EEFC] px-2.5 py-0.5 text-[11px] font-bold text-[#5A418C]">
                      {f.category}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#9A5226]">
                      {f.rating} <Star className="h-3.5 w-3.5 fill-[#E89B62] text-[#E89B62]" />
                    </span>
                    <span className="text-xs text-[#6E6682]">
                      by <strong>{f.isAnonymous ? 'Anonymous' : f.user?.name || 'Student'}</strong>
                      {f.menuItem?.name ? ` • ${f.menuItem.name}` : ''}
                    </span>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
                <p className="text-sm text-[#353044]">{f.comment}</p>
                {f.adminResponse && (
                  <p className="rounded-xl bg-[#DDF1E6]/60 border border-[#BEE2CE] px-3 py-2 text-xs text-[#246A4D]">
                    <strong>Response:</strong> {f.adminResponse}
                  </p>
                )}
                {isAdmin && f.status !== 'Resolved' && (
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => resolve(f._id, 'In Review', 'We are looking into this issue.')}
                      className="rounded-xl bg-[#E6DDF5] px-3 py-1.5 text-[11px] font-bold text-[#5A418C] cursor-pointer"
                    >
                      Mark In Review
                    </button>
                    <button
                      onClick={() => resolve(f._id, 'Resolved', 'Resolved by SmartBite management. Thank you for reporting!')}
                      className="rounded-xl bg-[#DDF1E6] px-3 py-1.5 text-[11px] font-bold text-[#246A4D] cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/notifications');
      setList(data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    load();
  };

  const markOne = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  if (loading) return <LoadingState label="Loading notifications..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Real-Time Alerts"
        title="Notifications"
        subtitle="Order confirmations, ready alerts, delivery delays, menu updates, and low-stock notifications."
        action={
          <button
            onClick={markAllRead}
            className="rounded-2xl border border-[#E6DDF5] bg-white px-4 py-2 text-xs font-bold text-[#5A418C] hover:bg-[#F3EEFC] transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />

      {list.length === 0 ? (
        <EmptyState icon={Bell} title="No new notifications" description="You have reviewed all recent campus alerts." />
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markOne(n._id)}
              className={`sb-card p-5 flex items-start justify-between gap-4 transition cursor-pointer ${
                n.isRead ? 'opacity-75' : 'border-[#C9B8E6] bg-gradient-to-r from-[#FAF7FE] to-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6DDF5] text-[#5A418C]">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#353044]">{n.title}</p>
                  <p className="text-xs text-[#6E6682] mt-1">{n.message}</p>
                  <p className="text-[11px] text-[#9A91AE] mt-1.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </div>
              {!n.isRead && <span className="h-2.5 w-2.5 rounded-full bg-[#B86A89] shrink-0 mt-2" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
