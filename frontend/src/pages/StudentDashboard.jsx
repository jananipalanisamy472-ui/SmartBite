import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CalendarCheck2,
  UtensilsCrossed,
  Truck,
  Bell,
  Clock,
  Star,
  Wallet,
  ArrowRight,
  MessageSquareHeart,
  QrCode,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { getApiError } from '../services/api';
import { StatCard, StatusBadge, LoadingState, ErrorState, FoodImage, EmptyState } from '../components/UI';
import { StaggerGrid, StaggerItem, RevealSection } from '../components/Motion';

export default function StudentDashboard() {
  const { user, refreshMe } = useAuth();
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [specials, setSpecials] = useState([]);
  const [availableMenu, setAvailableMenu] = useState([]);
  const [counters, setCounters] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const today = new Date().toISOString().slice(0, 10);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [menuRes, fullMenuRes, countersRes, bookRes, orderRes, delRes, notifRes] = await Promise.all([
        api.get('/foodcourt/menu?specialsOnly=true'),
        api.get('/foodcourt/menu?status=Available'),
        api.get('/foodcourt/counters'),
        api.get(`/mess/my-bookings?date=${today}`),
        api.get('/orders'),
        api.get('/deliveries'),
        api.get('/notifications'),
      ]);
      setSpecials((menuRes.data.data || []).slice(0, 4));
      setAvailableMenu((fullMenuRes.data.data || []).slice(0, 6));
      setCounters(countersRes.data.data || []);
      setBookings(bookRes.data.data || []);
      setOrders((orderRes.data.data || []).slice(0, 5));
      setDeliveries((delRes.data.data || []).filter((d) => d.status !== 'Delivered').slice(0, 3));
      setNotifications((notifRes.data.data || []).slice(0, 4));
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadData();
    refreshMe();
  }, [loadData, refreshMe]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => loadData();
    socket.on('order:updated', onUpdate);
    socket.on('delivery:updated', onUpdate);
    socket.on('notification:new', onUpdate);
    socket.on('counter:updated', onUpdate);
    return () => {
      socket.off('order:updated', onUpdate);
      socket.off('delivery:updated', onUpdate);
      socket.off('notification:new', onUpdate);
      socket.off('counter:updated', onUpdate);
    };
  }, [socket, loadData]);

  if (loading) return <LoadingState label="Preparing your campus dining overview..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
  const activeOrders = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
  const delayedDelivery = deliveries.find((d) => d.status === 'Delayed');

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <section className="sb-gradient-banner rounded-3xl p-6 sm:p-8 border border-[#E6DDF5] shadow-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#5A418C] shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              {user?.hostel?.name ? `${user.hostel.name} • Room ${user.roomNumber || '—'}` : 'Campus Dining Portal'}
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold text-[#353044]">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              {(user?.name || 'Student').split(' ')[0]}!
            </h1>
            <p className="mt-2 text-sm text-[#4F4766] max-w-xl">
              Check live food court crowd levels, book your hostel mess meals with QR passes, and track campus deliveries in real time.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link to="/food-court" className="sb-gradient-btn rounded-2xl px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4" /> Order from Food Court
              </Link>
              <Link
                to="/mess-booking"
                className="rounded-2xl bg-white/85 border border-white px-5 py-2.5 text-xs font-bold text-[#353044] hover:bg-white transition inline-flex items-center gap-2 shadow-xs"
              >
                <QrCode className="h-4 w-4 text-[#7A5EB0]" /> View Mess QR Pass
              </Link>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <img
              src="https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=360&q=80"
              alt="Ghee Roast Dosa"
              className="h-36 w-36 rounded-3xl object-cover shadow-lg border-4 border-white/80 rotate-2 sb-animate-float"
            />
            <img
              src="https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=300&q=80"
              alt="Lavender Cold Coffee"
              className="h-28 w-28 rounded-3xl object-cover shadow-lg border-4 border-white/80 -rotate-3 mt-6 sb-animate-float-delayed"
            />
          </div>
        </div>
      </section>

      {delayedDelivery && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] px-5 py-3.5 text-xs text-[#9E3859]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Delay Alert:</strong> {delayedDelivery.mealType || 'Your'} delivery to {delayedDelivery.hostel?.name} is delayed (~{delayedDelivery.etaMinutes} min). {delayedDelivery.delayReason}
            </span>
          </div>
          <Link to="/deliveries" className="font-bold underline">
            Track live
          </Link>
        </div>
      )}

      {/* Key Metrics */}
      <StaggerGrid className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StaggerItem>
          <StatCard
            title="Campus Wallet"
            value={`₹${user?.walletBalance ?? 0}`}
            subtitle="Instant cashless checkout"
            icon={Wallet}
            tone="lavender"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Today's Mess Meals"
            value={activeBookings.length}
            subtitle={`${bookings.filter((b) => b.status === 'Collected').length} collected today`}
            icon={CalendarCheck2}
            tone="mint"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Active Orders"
            value={activeOrders.length}
            subtitle={`${orders.length} recent total`}
            icon={UtensilsCrossed}
            tone="pink"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Live Deliveries"
            value={deliveries.length}
            subtitle={delayedDelivery ? '1 delayed alert' : 'On schedule'}
            icon={Truck}
            tone="peach"
          />
        </StaggerItem>
      </StaggerGrid>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Specials + Counters */}
        <div className="xl:col-span-8 space-y-6">
          {/* Today's Available Menu Quick Preview */}
          <RevealSection className="sb-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#353044] flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#1F6145] sb-live-dot" />
                  Available Now — Order Ahead
                </h2>
                <p className="text-xs text-[#6E6682]">Freshly prepared dishes by Breakfast, Lunch, Snacks &amp; Dinner • Pay via Online Payment or Cash</p>
              </div>
              <Link to="/food-court" className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5EB0] hover:underline">
                View Full Menu <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableMenu.map((item) => (
                <Link
                  key={item._id}
                  to="/food-court"
                  className="group flex items-center gap-3 rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] p-2.5 hover:border-[#B4DFC7] hover:bg-[#F3FBF6] hover:-translate-y-0.5 transition-all"
                >
                  <FoodImage src={item.image} alt={item.name} className="h-14 w-14 rounded-xl shrink-0 group-hover:scale-105" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#353044] truncate">{item.name}</p>
                    <p className="text-[10px] text-[#6E6682] truncate">{item.counter?.name}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-display text-xs font-extrabold text-[#5A418C]">₹{item.price}</span>
                      <span className="text-[10px] font-bold text-[#1F6145]">{item.stockRemaining} left</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </RevealSection>

          {/* Today's Specials */}
          <div className="sb-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#353044]">Today’s Chef Specials</h2>
                <p className="text-xs text-[#6E6682]">Fresh picks with live counter availability</p>
              </div>
              <Link to="/food-court" className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5EB0] hover:underline">
                Full Menu <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {specials.map((item) => (
                <Link
                  key={item._id}
                  to="/food-court"
                  className="group flex gap-3.5 rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] p-3 hover:border-[#C9B8E6] hover:bg-white transition"
                >
                  <FoodImage src={item.image} alt={item.name} className="h-20 w-20 rounded-xl shrink-0" />
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[#353044] truncate group-hover:text-[#7A5EB0] transition">
                          {item.name}
                        </p>
                        <StatusBadge status={item.status} className="text-[10px] px-2 py-0" />
                      </div>
                      <p className="text-[11px] text-[#6E6682] truncate mt-0.5">{item.counter?.name}</p>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-display text-sm font-bold text-[#353044]">₹{item.price}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5226]">
                        <Star className="h-3 w-3 fill-[#F0A46A] text-[#F0A46A]" />
                        {item.ratingAverage}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Food Court Live Crowd Indicators */}
          <div className="sb-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#353044]">Food Court Live Status</h2>
                <p className="text-xs text-[#6E6682]">Queue count, active tokens &amp; estimated waiting time</p>
              </div>
              <Link to="/food-court" className="text-xs font-bold text-[#7A5EB0] hover:underline">
                Browse Counters
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {counters.map((c) => (
                <div key={c._id} className="rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#353044] truncate">{c.name}</span>
                    </div>
                    <p className="text-[11px] text-[#6E6682] mt-0.5">{c.cuisineType}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#F1EBF8]">
                    <StatusBadge status={c.crowdLevel} />
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E6682]">
                      <Clock className="h-3 w-3" /> ~{c.avgWaitMinutes}m
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#6E6682]">
                    <span>Token #{c.currentToken}</span>
                    <span>{c.queueCount} in queue</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="sb-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#353044]">Recent Food Court Orders</h2>
              <Link to="/food-court" className="text-xs font-bold text-[#7A5EB0] hover:underline">
                Order History
              </Link>
            </div>
            {orders.length === 0 ? (
              <EmptyState title="No orders yet" description="Grab something delicious from the Smart Food Court!" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ECE5F5] text-[#6E6682]">
                      <th className="py-2.5 pr-4 font-semibold">Token</th>
                      <th className="py-2.5 pr-4 font-semibold">Counter &amp; Items</th>
                      <th className="py-2.5 pr-4 font-semibold">Type</th>
                      <th className="py-2.5 pr-4 font-semibold">Amount</th>
                      <th className="py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECF9]">
                    {orders.map((o) => (
                      <tr key={o._id}>
                        <td className="py-3 pr-4 font-display font-bold text-[#5A418C]">#{o.tokenNumber}</td>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-[#353044]">{o.counter?.name}</p>
                          <p className="text-[11px] text-[#6E6682] truncate max-w-[220px]">
                            {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-[#6E6682]">{o.orderType}</td>
                        <td className="py-3 pr-4 font-bold text-[#353044]">₹{o.totalAmount}</td>
                        <td className="py-3">
                          <StatusBadge status={o.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Mess Bookings + Deliveries + Notifications */}
        <div className="xl:col-span-4 space-y-6">
          {/* Today's Mess Bookings */}
          <div className="sb-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#353044]">Today’s Hostel Mess</h2>
              <Link to="/mess-booking" className="text-xs font-bold text-[#7A5EB0] hover:underline">
                Manage
              </Link>
            </div>
            {bookings.length === 0 ? (
              <div className="rounded-2xl bg-[#F8F4FD] p-4 text-center text-xs text-[#6E6682]">
                No meals booked yet for today.
                <Link to="/mess-booking" className="block mt-2 font-bold text-[#7A5EB0] underline">
                  Book Meals Now
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {bookings.map((b) => (
                  <div key={b._id} className="flex items-center justify-between rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-[#353044]">{b.mealType}</p>
                      <p className="text-[11px] font-mono text-[#6E6682]">{b.qrToken}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Deliveries */}
          <div className="sb-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#353044]">Live Delivery Pulse</h2>
              <Link to="/deliveries" className="text-xs font-bold text-[#7A5EB0] hover:underline">
                View All
              </Link>
            </div>
            {deliveries.length === 0 ? (
              <p className="text-xs text-[#6E6682] py-3">All hostel deliveries are currently complete.</p>
            ) : (
              <div className="space-y-3">
                {deliveries.map((d) => (
                  <div key={d._id} className="rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#353044]">{d.hostel?.name}</span>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-[11px] text-[#6E6682] mt-1">{d.routeCheckpoint || d.deliveryType}</p>
                    <p className="text-[11px] font-semibold text-[#5A418C] mt-1.5">ETA: {d.etaMinutes} mins</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Notifications */}
          <div className="sb-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#353044] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#7A5EB0]" /> Updates
              </h2>
              <Link to="/notifications" className="text-xs font-bold text-[#7A5EB0] hover:underline">
                See All
              </Link>
            </div>
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div key={n._id} className="rounded-2xl bg-[#F8F4FD]/80 border border-[#EDE5F8] p-3">
                  <p className="text-xs font-bold text-[#353044]">{n.title}</p>
                  <p className="text-[11px] text-[#6E6682] mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
            <Link
              to="/feedback"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#E6DDF5] bg-white py-2 text-xs font-semibold text-[#5A418C] hover:bg-[#F3EEFC] transition"
            >
              <MessageSquareHeart className="h-3.5 w-3.5" /> Rate Today’s Food
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
