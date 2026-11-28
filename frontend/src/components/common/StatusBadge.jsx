const VARIANT_CLASSES = {
  loading: "bg-amber-50 text-amber-900 border-amber-200",
  online: "bg-emerald-50 text-emerald-900 border-emerald-200",
  offline: "bg-rose-50 text-rose-900 border-rose-200",
  neutral: "bg-slate-100 text-slate-800 border-slate-200",
};

const DOT_CLASSES = {
  loading: "bg-amber-600",
  online: "bg-emerald-600",
  offline: "bg-rose-600",
  neutral: "bg-slate-500",
};

export default function StatusBadge({ status = "loading", label }) {
  const badgeStyle = VARIANT_CLASSES[status] || VARIANT_CLASSES.neutral;
  const dotStyle = DOT_CLASSES[status] || DOT_CLASSES.neutral;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeStyle}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotStyle}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
