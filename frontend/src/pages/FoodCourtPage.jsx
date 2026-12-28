import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Clock,
  Star,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Flame,
  Receipt,
  UtensilsCrossed,
  CreditCard,
  Banknote,
  Wallet,
  Sunrise,
  Sun,
  Coffee,
  Moon,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSocket } from '../context/SocketContext';
import { PageHeader, StatusBadge, LoadingState, ErrorState, EmptyState, FoodImage, Modal } from '../components/UI';
import { StaggerGrid, StaggerItem, RevealSection } from '../components/Motion';

const MEAL_SECTIONS = [
  {
    key: 'Breakfast',
    title: 'Breakfast',
    hours: '07:15 AM – 09:30 AM',
    tagline: 'Warm South Indian classics, crisp dosas & morning brews',
    icon: Sunrise,
    gradient: 'from-[#FBE5D6]/85 via-[#FFF6EE] to-[#FDF0F4]',
    accent: 'text-[#9A5226]',
    badgeBg: 'bg-white/90 text-[#9A5226] border-[#F0CBB0]',
    border: 'border-[#F1D8C5]',
  },
  {
    key: 'Lunch',
    title: 'Lunch',
    hours: '12:15 PM – 02:30 PM',
    tagline: 'Hearty campus thalis, fragrant biryanis & protein bowls',
    icon: Sun,
    gradient: 'from-[#DDF1E6]/85 via-[#F3FBF6] to-[#E6DDF5]/60',
    accent: 'text-[#1F6145]',
    badgeBg: 'bg-white/90 text-[#1F6145] border-[#B4DFC7]',
    border: 'border-[#C8E6D6]',
  },
  {
    key: 'Snacks',
    title: 'Snacks',
    hours: '04:30 PM – 06:00 PM',
    tagline: 'Crispy evening bites, grilled sandwiches & cold coffees',
    icon: Coffee,
    gradient: 'from-[#F7DCE5]/85 via-[#FDF2F6] to-[#FBE5D6]/60',
    accent: 'text-[#9E3859]',
    badgeBg: 'bg-white/90 text-[#9E3859] border-[#EABFCF]',
    border: 'border-[#EDCBD7]',
  },
  {
    key: 'Dinner',
    title: 'Dinner',
    hours: '07:30 PM – 09:45 PM',
    tagline: 'Comfort curries, wok-tossed noodles & warm desserts',
    icon: Moon,
    gradient: 'from-[#E6DDF5]/90 via-[#F3EEFC] to-[#F7DCE5]/65',
    accent: 'text-[#5A418C]',
    badgeBg: 'bg-white/90 text-[#5A418C] border-[#D2C3EB]',
    border: 'border-[#DDD1F0]',
  },
];

const MEAL_FILTERS = ['All', 'Breakfast', 'Lunch', 'Snacks', 'Dinner'];
const CATEGORIES = ['All', 'South Indian', 'North Indian', 'Fast Food', 'Beverages', 'Healthy', 'Combos', 'Desserts'];

export default function FoodCourtPage() {
  const { user, refreshMe } = useAuth();
  const { items: cart, addItem, updateQty, clearCart, count: cartCount, subtotal } = useCart();
  const { socket } = useSocket();

  const [tab, setTab] = useState('menu'); // menu | history
  const [counters, setCounters] = useState([]);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCounter, setSelectedCounter] = useState('all');
  const [mealType, setMealType] = useState('All');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [specialsOnly, setSpecialsOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [allMenuCounts, setAllMenuCounts] = useState({ available: 0, limited: 0, soldOut: 0 });

  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState('Pickup');
  const [paymentMethod, setPaymentMethod] = useState('Online Payment');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [toast, setToast] = useState(null);

  const canManageMenu = ['admin', 'kitchen'].includes(user?.role);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedCounter !== 'all') params.set('counter', selectedCounter);
      if (mealType !== 'All') params.set('mealType', mealType);
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('search', search.trim());
      if (vegOnly) params.set('vegOnly', 'true');
      if (specialsOnly) params.set('specialsOnly', 'true');

      const [cRes, mRes, oRes, fullMenuRes] = await Promise.all([
        api.get('/foodcourt/counters'),
        api.get(`/foodcourt/menu?${params.toString()}`),
        api.get('/orders'),
        api.get('/foodcourt/menu'),
      ]);
      setCounters(cRes.data.data || []);
      const filteredMenu = mRes.data.data || [];
      setMenu(availableOnly ? filteredMenu.filter((item) => item.status !== 'Sold Out') : filteredMenu);
      setOrders(oRes.data.data || []);
      const all = fullMenuRes.data.data || [];
      setAllMenuCounts({
        available: all.filter((i) => i.status === 'Available').length,
        limited: all.filter((i) => i.status === 'Limited').length,
        soldOut: all.filter((i) => i.status === 'Sold Out').length,
      });
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [selectedCounter, mealType, category, search, vegOnly, specialsOnly, availableOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('menu:updated', refresh);
    socket.on('counter:updated', refresh);
    socket.on('order:updated', refresh);
    return () => {
      socket.off('menu:updated', refresh);
      socket.off('counter:updated', refresh);
      socket.off('order:updated', refresh);
    };
  }, [socket, loadData]);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setPlacing(true);
    try {
      const payload = {
        items: cart.map((c) => ({ menuItem: c.menuItem._id, quantity: c.quantity })),
        orderType,
        paymentMethod,
        deliveryAddress,
      };
      const { data } = await api.post('/orders', payload);
      clearCart();
      setCartOpen(false);
      await refreshMe();
      await loadData();
      setTab('history');
      showToast(`Order placed! Your queue token is #${data.data.tokenNumber}.`);
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleQuickStatus = async (item, newStatus) => {
    try {
      await api.patch(`/foodcourt/menu/${item._id}`, { status: newStatus });
      const label = newStatus === 'Available' ? 'Available Now' : newStatus === 'Limited' ? 'Limited Stock' : 'Unavailable';
      showToast(`${item.name} updated to ${label}`);
      loadData();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  // Group dishes in strict Breakfast -> Lunch -> Snacks -> Dinner order
  const groupedSections = useMemo(() => {
    const targetSections =
      mealType === 'All' ? MEAL_SECTIONS : MEAL_SECTIONS.filter((s) => s.key === mealType);

    return targetSections
      .map((sec) => {
        const dishes = menu
          .filter((item) => (item.mealType || ['Lunch']).includes(sec.key))
          .sort((a, b) => {
            const rank = { Available: 0, Limited: 1, 'Sold Out': 2 };
            return (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
          });
        const availableNowCount = dishes.filter((d) => d.status === 'Available' || d.status === 'Limited').length;
        return { ...sec, dishes, availableNowCount };
      })
      .filter((sec) => sec.dishes.length > 0);
  }, [menu, mealType]);

  const deliveryFee = orderType === 'Hostel Delivery' ? 15 : 0;

  const renderDishCard = (item) => {
    const inCart = cart.find((c) => c.menuItem._id === item._id);
    const unavailable = item.status === 'Sold Out';
    return (
      <StaggerItem key={`${item._id}`} className="h-full">
        <div
          className={`group sb-card overflow-hidden flex flex-col h-full transition-all duration-300 ${
            unavailable ? 'opacity-80' : 'hover:-translate-y-1 hover:shadow-[0_18px_38px_-14px_rgba(90,65,140,0.22)] hover:border-[#D2C3EB]'
          }`}
        >
          <div className="relative h-48 w-full overflow-hidden bg-[#F5F0FC]">
            <FoodImage
              src={item.image}
              alt={item.name}
              className={`h-full w-full ${unavailable ? 'grayscale-[35%]' : 'group-hover:scale-105'}`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#353044]/45 to-transparent" />
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <StatusBadge status={item.status} className="bg-white/95 backdrop-blur-xs shadow-sm" />
              {item.isSpecial && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#353044]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                  <Sparkles className="h-3 w-3 text-[#F7DCE5]" /> Chef’s Special
                </span>
              )}
            </div>
            <span
              className={`absolute top-3 right-3 h-5 w-5 rounded-md bg-white/95 border flex items-center justify-center shadow-sm ${
                item.isVeg ? 'border-[#1F6145]' : 'border-[#9E3859]'
              }`}
              title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${item.isVeg ? 'bg-[#1F6145]' : 'bg-[#9E3859]'}`} />
            </span>
            <span className="absolute bottom-2.5 left-3 rounded-full bg-white/90 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-[#5A418C] shadow-xs">
              {item.counter?.name || 'Food Court'}
            </span>
          </div>

          <div className="p-4 flex-1 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-[15px] font-bold text-[#353044] leading-snug group-hover:text-[#7A5EB0] transition-colors">
                {item.name}
              </h3>
              <span className="font-display text-[15px] font-extrabold text-[#5A418C] shrink-0">₹{item.price}</span>
            </div>
            <p className="text-xs text-[#6E6682] mt-1.5 line-clamp-2 flex-1 leading-relaxed">{item.description}</p>

            <div className="mt-3 flex items-center justify-between text-[11px] text-[#6E6682]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#9A5226]">
                <Star className="h-3 w-3 fill-[#F0A46A] text-[#F0A46A]" />
                {item.ratingAverage} ({item.ratingCount})
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> {item.prepTimeMins} min
              </span>
              <span className={item.stockRemaining <= 8 && !unavailable ? 'font-bold text-[#9A5226]' : ''}>
                {unavailable ? 'Restocking soon' : `${item.stockRemaining} servings left`}
              </span>
            </div>

            {canManageMenu ? (
              <div className="mt-3.5 pt-3 border-t border-[#F1EBF8] flex gap-1.5">
                {[
                  { key: 'Available', label: 'Available Now' },
                  { key: 'Limited', label: 'Limited' },
                  { key: 'Sold Out', label: 'Unavailable' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => handleQuickStatus(item, opt.key)}
                    className={`flex-1 rounded-xl py-1.5 text-[10px] font-bold border transition cursor-pointer ${
                      item.status === opt.key
                        ? 'bg-[#353044] text-white border-[#353044]'
                        : 'bg-[#FFFDF9] text-[#6E6682] border-[#E6DDF5] hover:bg-[#F3EEFC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3.5 pt-3 border-t border-[#F1EBF8]">
                {inCart ? (
                  <div className="flex items-center justify-between rounded-xl bg-[#F3EEFC] px-2 py-1 border border-[#E0D4F2]">
                    <button
                      onClick={() => updateQty(item._id, -1)}
                      className="rounded-lg bg-white p-1.5 text-[#5A418C] shadow-xs hover:scale-105 transition cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold text-[#353044]">{inCart.quantity} in cart</span>
                    <button
                      onClick={() => addItem(item)}
                      className="rounded-lg bg-[#7A5EB0] p-1.5 text-white shadow-xs hover:scale-105 transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <motion.button
                    whileTap={unavailable ? {} : { scale: 0.97 }}
                    disabled={unavailable}
                    onClick={() => addItem(item)}
                    className={`w-full rounded-xl py-2.5 text-xs font-bold transition-all ${
                      unavailable
                        ? 'bg-[#F3F1F6] text-[#9A93A8] cursor-not-allowed'
                        : 'bg-gradient-to-r from-[#EFE9FA] to-[#F9E7EE] text-[#353044] border border-[#DFD2F2] hover:from-[#7A5EB0] hover:to-[#A66E98] hover:text-white hover:border-transparent hover:shadow-md cursor-pointer'
                    }`}
                  >
                    {unavailable ? 'Currently Unavailable' : 'Add to Order'}
                  </motion.button>
                )}
              </div>
            )}
          </div>
        </div>
      </StaggerItem>
    );
  };

  return (
    <div className="space-y-7">
      <PageHeader
        badge="Curated Campus Dining • Live Menu"
        title="Smart Food Court"
        subtitle="Browse freshly photographed dishes organized by Breakfast, Lunch, Snacks & Dinner with real-time availability."
        action={
          <>
            <div className="inline-flex rounded-2xl border border-[#ECE5F5] bg-white p-1 shadow-xs">
              <button
                onClick={() => setTab('menu')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                  tab === 'menu' ? 'bg-[#E6DDF5] text-[#353044]' : 'text-[#6E6682]'
                }`}
              >
                Explore Menu
              </button>
              <button
                onClick={() => setTab('history')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  tab === 'history' ? 'bg-[#E6DDF5] text-[#353044]' : 'text-[#6E6682]'
                }`}
              >
                <Receipt className="h-3.5 w-3.5" /> Order History ({orders.length})
              </button>
            </div>
            {user?.role === 'student' && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setCartOpen(true)}
                className="sb-gradient-btn rounded-2xl px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                Order Bag ({cartCount}) • ₹{subtotal}
              </motion.button>
            )}
          </>
        }
      />

      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold border ${
            toast.tone === 'error'
              ? 'bg-[#FDF0F4] text-[#9E3859] border-[#EABFCF]'
              : 'bg-[#DDF1E6] text-[#1F6145] border-[#B4DFC7]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {toast.msg}
        </motion.div>
      )}

      {tab === 'menu' ? (
        <>
          {/* Live Counters Strip */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {counters.map((c) => {
              const active = selectedCounter === c._id;
              return (
                <StaggerItem key={c._id}>
                  <button
                    onClick={() => setSelectedCounter(active ? 'all' : c._id)}
                    className={`w-full text-left rounded-3xl border p-4 transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-[#EFE9FA] to-[#FDF0F4] border-[#9A7FCE] shadow-md'
                        : 'sb-card sb-card-hover'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <FoodImage src={c.image} alt={c.name} className="h-14 w-14 rounded-2xl shrink-0" />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-[#353044] truncate">{c.name}</p>
                        <p className="text-[11px] text-[#6E6682] truncate">{c.location}</p>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <StatusBadge status={c.crowdLevel} className="text-[10px] px-2 py-0" />
                          <span className="text-[10px] font-semibold text-[#6E6682]">~{c.avgWaitMinutes}m</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#ECE5F5] flex items-center justify-between text-[11px] text-[#6E6682]">
                      <span>
                        Now serving: <strong className="text-[#5A418C]">#{c.currentToken}</strong>
                      </span>
                      <span>{c.queueCount} waiting</span>
                    </div>
                  </button>
                </StaggerItem>
              );
            })}
          </StaggerGrid>

          {/* Professional Live Availability Banner */}
          <div className="sb-card p-4 bg-gradient-to-r from-[#EEF8F2] via-[#FFFDF9] to-[#F5F0FC] border-[#D3E8DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-display font-bold text-[#353044]">Live Kitchen Status:</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF1E6] border border-[#B4DFC7] px-3 py-1 font-bold text-[#1F6145]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1F6145] sb-live-dot" />
                {allMenuCounts.available} Available Now
              </span>
              <span className="rounded-full bg-[#FBE5D6] border border-[#F0CBB0] px-3 py-1 font-bold text-[#9A5226]">
                {allMenuCounts.limited} Limited Stock
              </span>
              <span className="rounded-full bg-[#F7DCE5] border border-[#EABFCF] px-3 py-1 font-bold text-[#9E3859]">
                {allMenuCounts.soldOut} Currently Unavailable
              </span>
            </div>
            <button
              onClick={() => setAvailableOnly((v) => !v)}
              className={`rounded-xl px-4 py-2 text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                availableOnly
                  ? 'bg-[#1F6145] border-[#1F6145] text-white shadow-sm'
                  : 'bg-white border-[#B4DFC7] text-[#1F6145] hover:bg-[#DDF1E6]'
              }`}
            >
              {availableOnly ? 'Showing Available Now Only ✓' : 'Filter: Available Now'}
            </button>
          </div>

          {/* Search & Meal Session Tabs */}
          <div className="sb-card p-4 space-y-3.5">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#9A8BB8] absolute left-3.5 top-3" />
                <input
                  className="sb-input pl-10"
                  placeholder="Search dosa, idli, biryani, cold coffee, quinoa..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F0FC] p-1 rounded-2xl border border-[#ECE5F5]">
                {MEAL_FILTERS.map((m) => {
                  const active = mealType === m;
                  return (
                    <button
                      key={m}
                      onClick={() => setMealType(m)}
                      className={`relative rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        active ? 'text-white' : 'text-[#5A418C] hover:text-[#353044]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="mealFilterPill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#7A5EB0] to-[#A66E98] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{m}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F1EBF8]">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      category === cat
                        ? 'bg-[#F7DCE5] border-[#EABFCF] text-[#9E3859]'
                        : 'bg-white border-[#ECE5F5] text-[#6E6682] hover:border-[#C9B8E6]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setVegOnly((v) => !v)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    vegOnly ? 'bg-[#DDF1E6] border-[#B4DFC7] text-[#1F6145]' : 'bg-white border-[#ECE5F5] text-[#6E6682]'
                  }`}
                >
                  Pure Veg
                </button>
                <button
                  onClick={() => setSpecialsOnly((v) => !v)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                    specialsOnly ? 'bg-[#FBE5D6] border-[#F0CBB0] text-[#9A5226]' : 'bg-white border-[#ECE5F5] text-[#6E6682]'
                  }`}
                >
                  <Flame className="h-3 w-3" /> Chef’s Specials
                </button>
              </div>
            </div>
          </div>

          {/* Menu Sections Ordered: Breakfast -> Lunch -> Snacks -> Dinner */}
          {loading ? (
            <LoadingState label="Preparing Breakfast, Lunch, Snacks & Dinner menu..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : groupedSections.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No matching dishes"
              description="Try clearing your search or turning off the filter pills."
            />
          ) : (
            <div className="space-y-9">
              {groupedSections.map((section, idx) => {
                const Icon = section.icon;
                return (
                  <RevealSection key={section.key} delay={idx * 0.04} className="space-y-4">
                    {/* Meal Session Header Banner */}
                    <div
                      className={`rounded-3xl border ${section.border} bg-gradient-to-r ${section.gradient} px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/90 shadow-xs ${section.accent}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-xl font-extrabold text-[#353044]">
                              {section.title}
                            </h2>
                            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#6E6682]">
                              {section.hours}
                            </span>
                          </div>
                          <p className="text-xs text-[#59506E] mt-0.5">{section.tagline}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${section.badgeBg}`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current sb-live-dot" />
                          {section.availableNowCount} Available Now
                        </span>
                        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#6E6682]">
                          {section.dishes.length} items
                        </span>
                      </div>
                    </div>

                    {/* Dish Photo Grid */}
                    <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {section.dishes.map(renderDishCard)}
                    </StaggerGrid>
                  </RevealSection>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Order History Tab */
        <div className="sb-card p-6">
          <h2 className="font-display text-lg font-bold text-[#353044] mb-4">Your Orders &amp; Queue Tokens</h2>
          {orders.length === 0 ? (
            <EmptyState icon={Receipt} title="No orders yet" description="Place your first food court order to get a live token." />
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o._id}
                  className="rounded-2xl border border-[#ECE5F5] bg-[#FFFDF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#D2C3EB] transition"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#E6DDF5] to-[#F7DCE5] text-[#353044]">
                      <span className="text-[10px] font-semibold uppercase text-[#5A418C]">Token</span>
                      <span className="font-display text-lg font-extrabold">#{o.tokenNumber}</span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#353044]">{o.counter?.name}</p>
                        <StatusBadge status={o.status} />
                      </div>
                      <p className="text-xs text-[#6E6682] mt-1">
                        {o.items.map((i) => `${i.quantity}× ${i.name}`).join(' • ')}
                      </p>
                      <p className="text-[11px] text-[#8E86A3] mt-1">
                        {o.orderNumber} • {o.orderType} • Est. wait {o.estimatedWaitMins} min • {new Date(o.placedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-display text-lg font-bold text-[#353044]">₹{o.totalAmount}</p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        o.paymentMethod === 'Cash'
                          ? 'bg-[#FBE5D6] border-[#F0CBB0] text-[#9A5226]'
                          : 'bg-[#DDF1E6] border-[#B4DFC7] text-[#1F6145]'
                      }`}
                    >
                      {o.paymentMethod} ({o.paymentStatus})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Checkout Modal with Online Payment & Cash Cards */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Order Summary & Checkout"
        subtitle={
          cart.length > 0
            ? `Ordering from ${cart[0].menuItem.counter?.name || 'Counter'} (1 counter per token)`
            : 'Add items to start an order'
        }
      >
        {cart.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="Cart is empty" description="Pick dishes from the Smart Food Court menu." />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {cart.map((c) => (
                <div key={c.menuItem._id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECE5F5] bg-white p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FoodImage src={c.menuItem.image} alt={c.menuItem.name} className="h-12 w-12 rounded-xl shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#353044] truncate">{c.menuItem.name}</p>
                      <p className="text-[11px] text-[#6E6682]">₹{c.menuItem.price} each</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => updateQty(c.menuItem._id, -1)} className="rounded-lg bg-[#F3EEFC] p-1 text-[#5A418C] cursor-pointer">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{c.quantity}</span>
                    <button onClick={() => addItem(c.menuItem)} className="rounded-lg bg-[#E6DDF5] p-1 text-[#5A418C] cursor-pointer">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => updateQty(c.menuItem._id, -99)} className="ml-1 rounded-lg p-1 text-[#9E3859] hover:bg-[#FDF0F4] cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#5A418C] block mb-1">Fulfillment</label>
              <select className="sb-input text-xs" value={orderType} onChange={(e) => setOrderType(e.target.value)}>
                <option value="Pickup">Counter Pickup (Free)</option>
                <option value="Hostel Delivery">Hostel Delivery (+₹15)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#5A418C] block mb-2">Choose Payment Option</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    value: 'Online Payment',
                    title: 'Online Payment',
                    desc: 'UPI / Card / NetBanking',
                    icon: CreditCard,
                  },
                  {
                    value: 'Cash',
                    title: 'Cash',
                    desc: orderType === 'Hostel Delivery' ? 'Cash on Delivery' : 'Pay at Counter',
                    icon: Banknote,
                  },
                  {
                    value: 'Campus Wallet',
                    title: 'Campus Wallet',
                    desc: `Balance: ₹${user?.walletBalance ?? 0}`,
                    icon: Wallet,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPaymentMethod(opt.value)}
                      className={`text-left rounded-2xl border p-3 transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-br from-[#EFE9FA] to-[#FDF0F4] border-[#7A5EB0] shadow-xs ring-2 ring-[#B9A5DC]/40'
                          : 'bg-white border-[#ECE5F5] hover:border-[#C9B8E6]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            active ? 'bg-[#7A5EB0] text-white' : 'bg-[#F3EEFC] text-[#5A418C]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-bold text-[#353044]">{opt.title}</span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-[#6E6682] font-medium">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {orderType === 'Hostel Delivery' && (
              <div>
                <label className="text-[11px] font-bold text-[#5A418C] block mb-1">Delivery Location</label>
                <input
                  className="sb-input text-xs"
                  placeholder={`${user?.hostel?.name || 'Hostel'}, Room ${user?.roomNumber || '—'}`}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </div>
            )}

            <div className="rounded-2xl bg-[#F8F4FD] border border-[#E6DDF5] p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6E6682]">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-[#6E6682]">
                <span>Delivery Fee</span>
                <span>₹{deliveryFee}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E6DDF5] font-display text-sm font-extrabold text-[#353044]">
                <span>Total</span>
                <span>₹{subtotal + deliveryFee}</span>
              </div>
            </div>

            <button
              disabled={placing}
              onClick={handleCheckout}
              className="sb-gradient-btn w-full rounded-2xl py-3 text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {placing ? 'Generating Queue Token...' : `Place Order • ₹${subtotal + deliveryFee}`}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
