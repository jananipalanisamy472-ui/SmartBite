import React from 'react';
import { Loader2, AlertCircle, Inbox, X } from 'lucide-react';

const STATUS_STYLES = {
  // Menu
  Available: 'bg-[#DDF1E6] text-[#1F6145] border-[#B4DFC7]',
  'Available Now': 'bg-[#DDF1E6] text-[#1F6145] border-[#B4DFC7]',
  Limited: 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  'Limited Stock': 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  'Sold Out': 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  'Currently Unavailable': 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  // Orders / Bookings / Deliveries
  Pending: 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  Confirmed: 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Preparing: 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Packed: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  Ready: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  'Out for Delivery': 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  'On the Way': 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  'Picked Up': 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  Assigned: 'bg-[#F3EEFC] text-[#5A418C] border-[#DFD3F2]',
  Delayed: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  Delivered: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Collected: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Booked: 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Emergency: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  Cancelled: 'bg-[#F1EFF5] text-[#6E6682] border-[#E0DAE8]',
  // Users
  Active: 'bg-[#DDF1E6] text-[#1F6145] border-[#B4DFC7]',
  Inactive: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  // Inventory
  'In Stock': 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  'Low Stock': 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  Critical: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  Expired: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  // Crowd
  Low: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Moderate: 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Busy: 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  Peak: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
  // Feedback
  Open: 'bg-[#FBE5D6] text-[#9A5226] border-[#F0CBB0]',
  'In Review': 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Resolved: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Approved: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Ordered: 'bg-[#E6DDF5] text-[#5A418C] border-[#D2C3EB]',
  Received: 'bg-[#DDF1E6] text-[#246A4D] border-[#BEE2CE]',
  Rejected: 'bg-[#F7DCE5] text-[#9E3859] border-[#EABFCF]',
};

const STATUS_LABELS = {
  Available: 'Available Now',
  Limited: 'Limited Stock',
  'Sold Out': 'Unavailable',
};

export function StatusBadge({ status, label, className = '' }) {
  const tone = STATUS_STYLES[status] || 'bg-[#F3EEFC] text-[#5A418C] border-[#DFD3F2]';
  const display = label || STATUS_LABELS[status] || status;
  const isLive = status === 'Available' || status === 'Available Now';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${isLive ? 'sb-live-dot' : 'opacity-80'}`} />
      {display}
    </span>
  );
}

const STAT_TONES = {
  lavender: 'from-[#EFE9FA] to-[#E6DDF5] text-[#5A418C]',
  pink: 'from-[#FCEBF0] to-[#F7DCE5] text-[#9E3859]',
  mint: 'from-[#EBF8F1] to-[#DDF1E6] text-[#246A4D]',
  peach: 'from-[#FEF2E9] to-[#FBE5D6] text-[#9A5226]',
};

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'lavender', trend }) {
  return (
    <div className="sb-card sb-card-hover p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6682]">{title}</p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#353044] truncate">{value}</p>
        {(subtitle || trend) && (
          <p className="mt-1.5 text-xs text-[#6E6682] flex items-center gap-1.5">
            {trend && <span className="font-semibold text-[#5A418C]">{trend}</span>}
            <span>{subtitle}</span>
          </p>
        )}
      </div>
      {Icon && (
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${
            STAT_TONES[tone] || STAT_TONES.lavender
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, action, badge }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {badge && (
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#E6DDF5] px-3 py-1 text-xs font-semibold text-[#5A418C]">
            {badge}
          </span>
        )}
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#353044]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#6E6682] max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading SmartBite data...' }) {
  return (
    <div className="sb-card flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6DDF5] text-[#5A418C] mb-3">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <p className="text-sm font-medium text-[#6E6682]">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-[#EABFCF] bg-[#FDF0F4] p-6 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7DCE5] text-[#9E3859]">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-[#353044]">Unable to load data</p>
      <p className="mt-1 text-xs text-[#6E6682]">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-xl bg-white border border-[#EABFCF] px-4 py-2 text-xs font-semibold text-[#9E3859] hover:bg-[#F7DCE5] transition cursor-pointer"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description, action }) {
  return (
    <div className="sb-card flex flex-col items-center justify-center py-14 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EEFC] text-[#7A5EB0] mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-bold text-[#353044]">{title}</h3>
      {description && <p className="mt-1 text-xs text-[#6E6682] max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353044]/35 backdrop-blur-sm">
      <div
        className={`relative w-full ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        } max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFFDF9] border border-[#E6DDF5] shadow-2xl p-6`}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#353044]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6E6682] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-[#6E6682] hover:bg-[#F3EEFC] hover:text-[#353044] transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FoodImage({ src, alt, className = '' }) {
  const [failed, setFailed] = React.useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#E6DDF5] via-[#F7DCE5] to-[#FBE5D6] text-[#5A418C] font-display font-bold text-xs ${className}`}
      >
        SmartBite
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover transition-transform duration-500 ease-out ${className}`}
      loading="lazy"
    />
  );
}
