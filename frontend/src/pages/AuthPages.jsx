import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Mail,
  Lock,
  User,
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  ChefHat,
  Truck,
  Quote,
  AlertCircle,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import api, { getApiError } from '../services/api';
import { FoodImage } from '../components/UI';

const DEMO_ACCOUNTS = [
  { role: 'Student', email: 'ananya@campus.edu', icon: GraduationCap, bg: 'bg-[#E6DDF5] text-[#5A418C]' },
  { role: 'Admin', email: 'admin@smartbite.edu', icon: ShieldCheck, bg: 'bg-[#F7DCE5] text-[#9E3859]' },
  { role: 'Kitchen', email: 'kitchen@smartbite.edu', icon: ChefHat, bg: 'bg-[#FBE5D6] text-[#9A5226]' },
  { role: 'Delivery', email: 'delivery@smartbite.edu', icon: Truck, bg: 'bg-[#DDF1E6] text-[#1F6145]' },
];

const FOOD_QUOTES = [
  {
    text: 'Good food is the foundation of genuine happiness — and great campus days begin with a warm, fresh meal.',
    author: 'SmartBite Campus Kitchen',
  },
  {
    text: 'Order ahead, skip the queue, and enjoy chef-prepared meals served right on time.',
    author: 'Seamless Campus Dining',
  },
  {
    text: 'Thoughtful planning turns everyday dining into a zero-waste campus tradition.',
    author: 'SmartBite Sustainability',
  },
];

const GALLERY_PHOTOS = [
  {
    src: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=700&q=80',
    label: 'Breakfast • Ghee Roast Dosa',
    span: 'col-span-2 row-span-1 h-44',
  },
  {
    src: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',
    label: 'Lunch • Dum Biryani',
    span: 'col-span-1 h-36',
  },
  {
    src: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80',
    label: 'Snacks • Cold Coffee',
    span: 'col-span-1 h-36',
  },
  {
    src: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=700&q=80',
    label: 'Dinner • Paneer Masala',
    span: 'col-span-2 h-36',
  },
];

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [hostel, setHostel] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [hostels, setHostels] = useState([]);

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((idx) => (idx + 1) % FOOD_QUOTES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isRegister) {
      api
        .get('/auth/hostels-public')
        .then(({ data }) => {
          setHostels(data.data || []);
          if (data.data?.[0]) setHostel(data.data[0]._id);
        })
        .catch(() => {});
    }
  }, [isRegister]);

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = isRegister
        ? await register({ name, email, password, rollNumber, phone, department, hostel: hostel || undefined, roomNumber })
        : await login(email, password);
      navigate(ROLE_HOME[user.role] || '/student', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Authentication failed. Please check your credentials and ensure the backend API is running.'));
    } finally {
      setSubmitting(false);
    }
  };

  const activeQuote = FOOD_QUOTES[quoteIdx];

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      {/* Full-bleed soft food photography backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1800&q=80"
          alt="Campus dining spread"
          className="h-full w-full object-cover scale-105 opacity-25 blur-[2px]"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#F4EEFC]/92 via-[#FFFDF9]/88 to-[#FCECF2]/92" />
      </div>

      {/* Floating ambient pastel orbs */}
      <div className="pointer-events-none fixed -top-24 -left-24 h-80 w-80 rounded-full bg-[#E6DDF5]/75 blur-3xl sb-animate-orb z-0" />
      <div
        className="pointer-events-none fixed -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#F7DCE5]/75 blur-3xl sb-animate-orb z-0"
        style={{ animationDelay: '2.2s' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left: Food Photography Mosaic & Rotating Quotes */}
        <div className="lg:col-span-6 rounded-[2rem] sb-gradient-banner border border-white/90 shadow-[0_26px_65px_-22px_rgba(90,65,140,0.28)] p-6 sm:p-8 flex flex-col justify-between gap-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/88 backdrop-blur-sm px-3.5 py-2 shadow-sm border border-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B6EC2] to-[#B87AA4] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-extrabold text-[#353044]">
                Smart<span className="text-[#7A5EB0]">Bite</span>
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#5A418C] border border-white">
              <UtensilsCrossed className="h-3 w-3" /> Breakfast • Lunch • Snacks • Dinner
            </span>
          </div>

          {/* Food Photography Grid */}
          <div className="grid grid-cols-2 gap-3">
            {GALLERY_PHOTOS.map((photo, i) => (
              <motion.div
                key={photo.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                className={`group relative overflow-hidden rounded-2xl border-2 border-white/90 shadow-md ${photo.span}`}
              >
                <FoodImage src={photo.src} alt={photo.label} className="h-full w-full group-hover:scale-105" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#353044]/72 via-[#353044]/25 to-transparent px-3 py-2">
                  <p className="text-[11px] font-bold text-white tracking-wide">{photo.label}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Animated Food Quote Card */}
          <div className="rounded-2xl bg-white/86 backdrop-blur-md border border-white p-5 shadow-sm">
            <div className="flex items-start gap-3 min-h-[76px]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6DDF5] text-[#5A418C]">
                <Quote className="h-4 w-4" />
              </span>
              <div className="flex-1 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={quoteIdx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="font-display text-sm sm:text-[15px] font-semibold italic leading-relaxed text-[#353044]">
                      “{activeQuote.text}”
                    </p>
                    <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5EB0]">
                      — {activeQuote.author}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-end gap-1.5">
              {FOOD_QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuoteIdx(idx)}
                  aria-label={`Show quote ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === quoteIdx ? 'w-6 bg-[#7A5EB0]' : 'w-1.5 bg-[#D6C8ED] hover:bg-[#B9A5DC]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: Elevated Sign-In / Registration Box */}
        <div className="lg:col-span-6 rounded-[2rem] bg-[#FFFDF9]/95 backdrop-blur-xl border border-[#E6DDF5] shadow-[0_26px_65px_-22px_rgba(90,65,140,0.24)] p-7 sm:p-10 flex flex-col justify-center">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDF1E6] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F6145] mb-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1F6145] sb-live-dot" />
                Live Menu • Available Now
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#353044]">
                {isRegister ? 'Create Student Account' : 'Sign In to SmartBite'}
              </h1>
              <p className="text-xs text-[#6E6682] mt-1">
                {isRegister
                  ? 'Register to browse fresh campus menus and pay online or with cash.'
                  : 'Access live menus, QR hostel mess passes, and real-time order tracking.'}
              </p>
            </div>
            <Link
              to={isRegister ? '/login' : '/register'}
              className="rounded-xl border border-[#E6DDF5] bg-white px-3.5 py-2 text-xs font-semibold text-[#5A418C] hover:bg-[#F3EEFC] transition whitespace-nowrap shadow-xs"
            >
              {isRegister ? 'Sign In' : 'Student Signup'}
            </Link>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] px-4 py-3 text-xs text-[#9E3859]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#5A418C] mb-1">Full Name</label>
                  <div className="relative">
                    <User className="h-4 w-4 text-[#9A8BB8] absolute left-3 top-3" />
                    <input
                      className="sb-input pl-9"
                      placeholder="Ananya Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A418C] mb-1">Roll Number</label>
                  <input
                    className="sb-input"
                    placeholder="22CS104"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className={`grid grid-cols-1 ${isRegister ? 'sm:grid-cols-2' : ''} gap-3.5`}>
              <div>
                <label className="block text-xs font-semibold text-[#5A418C] mb-1">Campus Email</label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#9A8BB8] absolute left-3 top-3" />
                  <input
                    type="email"
                    className="sb-input pl-9"
                    placeholder="you@campus.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A418C] mb-1">Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#9A8BB8] absolute left-3 top-3" />
                  <input
                    type="password"
                    className="sb-input pl-9"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
              </div>
            </div>

            {isRegister && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A418C] mb-1">Hostel</label>
                    <select className="sb-input" value={hostel} onChange={(e) => setHostel(e.target.value)}>
                      <option value="">Day Scholar</option>
                      {hostels.map((h) => (
                        <option key={h._id} value={h._id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A418C] mb-1">Room No.</label>
                    <input
                      className="sb-input"
                      placeholder="A-204"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A418C] mb-1">Phone</label>
                    <input
                      className="sb-input"
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A418C] mb-1">Department</label>
                  <input
                    className="sb-input"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                  />
                </div>
              </>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="sb-gradient-btn w-full rounded-2xl py-3.5 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : isRegister ? 'Create Account' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </form>

          {!isRegister && (
            <div className="mt-7 pt-5 border-t border-[#ECE5F5]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6682] mb-2.5">
                Quick Role Access <span className="font-normal normal-case">(Default Password: Password@123)</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      key={acc.role}
                      onClick={() => fillDemo(acc.email)}
                      className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#ECE5F5] bg-white p-3 hover:border-[#B9A5DC] hover:bg-[#F8F4FD] transition cursor-pointer shadow-xs"
                    >
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${acc.bg}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-bold text-[#353044]">{acc.role}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] text-[#8E86A3]">
            Online Payment &amp; Cash available • SmartBite © 2026
          </p>
        </div>
      </motion.div>
    </div>
  );
}
