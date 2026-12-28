import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  CalendarCheck2,
  Truck,
  ChefHat,
  Package,
  BarChart3,
  ShieldCheck,
  Building2,
  Bell,
  MessageSquareHeart,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  Sparkles,
  Wifi,
  WifiOff,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { PageTransition } from '../components/Motion';

const NAV_BY_ROLE = {
  student: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard },
    { to: '/food-court', label: 'Food Court', icon: UtensilsCrossed },
    { to: '/mess-booking', label: 'Hostel Mess & QR', icon: CalendarCheck2 },
    { to: '/deliveries', label: 'Delivery Tracking', icon: Truck },
    { to: '/feedback', label: 'Ratings & Feedback', icon: MessageSquareHeart },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  admin: [
    { to: '/admin', label: 'Admin Console', icon: ShieldCheck },
    { to: '/food-court', label: 'Food Court Menu', icon: UtensilsCrossed },
    { to: '/mess-booking', label: 'Hostel Mess & QR', icon: CalendarCheck2 },
    { to: '/kitchen', label: 'Kitchen Queue', icon: ChefHat },
    { to: '/deliveries', label: 'Delivery Ops', icon: Truck },
    { to: '/inventory', label: 'Inventory & Suppliers', icon: Package },
    { to: '/analytics', label: 'Demand & Wastage', icon: BarChart3 },
    { to: '/feedback', label: 'Complaints & Reviews', icon: MessageSquareHeart },
    { to: '/notifications', label: 'Alerts', icon: Bell },
  ],
  kitchen: [
    { to: '/kitchen', label: 'Kitchen Queue', icon: ChefHat },
    { to: '/mess-booking', label: 'QR Meal Verify', icon: CalendarCheck2 },
    { to: '/food-court', label: 'Live Menu Status', icon: UtensilsCrossed },
    { to: '/inventory', label: 'Stock & Alerts', icon: Package },
    { to: '/analytics', label: 'Prep & Demand', icon: BarChart3 },
    { to: '/notifications', label: 'Alerts', icon: Bell },
  ],
  delivery: [
    { to: '/delivery', label: 'Dispatch Board', icon: Truck },
    { to: '/deliveries', label: 'All Routes', icon: Building2 },
    { to: '/notifications', label: 'Alerts', icon: Bell },
  ],
};

const ROLE_LABELS = {
  student: 'Student Portal',
  admin: 'Admin Suite',
  kitchen: 'Kitchen Desk',
  delivery: 'Delivery Rider',
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { socket, connected } = useSocket();
  const { count: cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.student;

  useEffect(() => {
    let mounted = true;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (mounted) {
          setUnreadCount((data.data || []).filter((n) => !n.isRead).length);
        }
      } catch {
        /* ignore */
      }
    };
    fetchUnread();
    if (socket) {
      const onNew = () => setUnreadCount((c) => c + 1);
      socket.on('notification:new', onNew);
      return () => {
        mounted = false;
        socket.off('notification:new', onNew);
      };
    }
    return () => {
      mounted = false;
    };
  }, [socket, user?._id]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B9A5DC] via-[#D6A6C4] to-[#F7DCE5] shadow-md text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <span className="font-display text-xl font-extrabold tracking-tight text-[#353044]">
            Smart<span className="text-[#7A5EB0]">Bite</span>
          </span>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6682]">
            {ROLE_LABELS[user?.role] || 'Campus Dining'}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isBell = item.to === '/notifications';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#E6DDF5] to-[#F7DCE5]/80 text-[#353044] shadow-sm border border-[#D8C9EE]'
                    : 'text-[#6E6682] hover:bg-[#F3EEFC]/75 hover:text-[#353044] border border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0 text-[#7A5EB0]" />
                <span className="truncate">{item.label}</span>
              </span>
              {isBell && unreadCount > 0 && (
                <span className="rounded-full bg-[#B86A89] px-2 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="p-3.5 mt-auto">
        <div className="rounded-2xl bg-gradient-to-br from-[#F5F0FC] to-[#FDF0F4] border border-[#E6DDF5] p-3.5 mb-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-bold text-[#5A418C] border border-[#E6DDF5]">
              {(user?.name || 'U')
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#353044]">{user?.name}</p>
              <p className="truncate text-[11px] text-[#6E6682]">
                {user?.hostel?.name || user?.counter?.name || user?.email}
              </p>
            </div>
          </div>
          {user?.role === 'student' && (
            <div className="mt-2.5 flex items-center justify-between rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] border border-[#EDE6F7]">
              <span className="flex items-center gap-1.5 text-[#6E6682] font-medium">
                <Wallet className="h-3.5 w-3.5 text-[#7A5EB0]" /> Wallet
              </span>
              <span className="font-bold text-[#353044]">₹{user?.walletBalance ?? 0}</span>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#ECE5F5] bg-white px-3 py-2.5 text-xs font-semibold text-[#6E6682] hover:bg-[#FDF0F4] hover:text-[#9E3859] hover:border-[#EABFCF] transition cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[262px] lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFDF9]/90 backdrop-blur-xl border-r border-[#ECE5F5] z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#353044]/35 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-[270px] max-w-[82vw] bg-[#FFFDF9] h-full shadow-2xl border-r border-[#ECE5F5] z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-xl p-2 text-[#6E6682] hover:bg-[#F3EEFC]"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col lg:pl-[262px] min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#ECE5F5] bg-[#FFFDF9]/80 backdrop-blur-md px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-[#ECE5F5] bg-white p-2 text-[#353044] hover:bg-[#F3EEFC]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#F5F0FC] border border-[#E6DDF5] px-3 py-1 text-xs font-medium text-[#5A418C]">
              {connected ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-[#246A4D]" />
                  <span>Live updates active</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-[#9A5226]" />
                  <span>Syncing...</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'student' && (
              <button
                onClick={() => navigate('/food-court')}
                className="relative flex items-center gap-2 rounded-xl border border-[#E6DDF5] bg-white px-3 py-2 text-xs font-semibold text-[#353044] hover:bg-[#F3EEFC] transition cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4 text-[#7A5EB0]" />
                <span className="hidden sm:inline">Food Court</span>
                {cartCount > 0 && (
                  <span className="rounded-full bg-[#7A5EB0] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={() => navigate('/notifications')}
              className="relative rounded-xl border border-[#E6DDF5] bg-white p-2 text-[#5A418C] hover:bg-[#F3EEFC] transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B86A89] px-1 text-[9px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          <PageTransition key={location.pathname}>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
