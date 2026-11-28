import {
  AlertTriangleIcon,
  InfoIcon,
  RefreshIcon,
  WifiOffIcon,
} from "./Icons.jsx";

const VARIANT_CONFIG = {
  loading: {
    container: "border-slate-200 bg-slate-50 text-slate-700",
    iconColor: "text-teal-700",
    Icon: RefreshIcon,
    role: "status",
  },
  empty: {
    container: "border-slate-200 bg-slate-50 text-slate-700",
    iconColor: "text-slate-500",
    Icon: InfoIcon,
    role: "status",
  },
  unavailable: {
    container: "border-amber-200 bg-amber-50/70 text-amber-950",
    iconColor: "text-amber-700",
    Icon: InfoIcon,
    role: "status",
  },
  error: {
    container: "border-rose-200 bg-rose-50 text-rose-950",
    iconColor: "text-rose-700",
    Icon: AlertTriangleIcon,
    role: "alert",
  },
  offline: {
    container: "border-rose-200 bg-rose-50 text-rose-950",
    iconColor: "text-rose-700",
    Icon: WifiOffIcon,
    role: "alert",
  },
};

export default function StateNotice({
  variant = "empty",
  title,
  message,
  actionLabel,
  onAction,
}) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.empty;
  const Icon = config.Icon;

  return (
    <div
      role={config.role}
      aria-live={config.role === "alert" ? "assertive" : "polite"}
      className={`rounded-xl border p-4 ${config.container}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Icon
            className={`mt-0.5 h-5 w-5 ${config.iconColor} ${
              variant === "loading" ? "animate-spin" : ""
            }`}
          />
          <div>
            <p className="text-sm font-semibold">{title}</p>
            {message && (
              <p className="mt-1 text-sm leading-relaxed opacity-90">{message}</p>
            )}
          </div>
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-current/20 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-2xs transition-colors hover:bg-slate-100"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
