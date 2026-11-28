import { WindIcon } from "../common/Icons.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import LocationSelector from "../air-quality/LocationSelector.jsx";

const SECTION_LINKS = [
  { href: "#aqi-overview-heading", label: "Overview" },
  { href: "#pollutants-heading", label: "Pollutants" },
  { href: "#action-plan-heading", label: "Action Plan" },
  { href: "#indoor-air-heading", label: "Indoor Air" },
  { href: "#commute-heading", label: "Commute" },
  { href: "#assistant-chat-heading", label: "AI Assistant" },
  { href: "#profile-settings-heading", label: "Profile" },
];

export default function Header({
  apiStatus,
  apiLabel,
  selectedLocation,
  onSelectLocation,
  onRefresh,
  isRefreshing,
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto max-w-7xl px-4 pt-3.5 pb-2 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs"
                aria-hidden="true"
              >
                <WindIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  SmogSathi AI
                </h1>
                <p className="text-xs text-slate-600">
                  Urban Air Quality &amp; Low-Emission Family Assistant
                </p>
              </div>
            </div>

            <div className="lg:hidden">
              <StatusBadge status={apiStatus} label={apiLabel} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <LocationSelector
              selectedLocation={selectedLocation}
              onSelectLocation={onSelectLocation}
              onRefresh={onRefresh}
              isRefreshing={isRefreshing}
            />
            <div className="hidden lg:block">
              <StatusBadge status={apiStatus} label={apiLabel} />
            </div>
          </div>
        </div>

        <nav
          aria-label="Dashboard sections"
          className="mt-3 flex gap-1.5 overflow-x-auto border-t border-slate-100 pt-2"
        >
          {SECTION_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-900"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
