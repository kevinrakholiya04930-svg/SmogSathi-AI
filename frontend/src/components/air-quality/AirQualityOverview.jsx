import Card from "../common/Card.jsx";
import { ActivityIcon, InfoIcon, MapPinIcon } from "../common/Icons.jsx";
import StateNotice from "../common/StateNotice.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import {
  classifyEuropeanAqi,
  classifyUsAqi,
} from "../../data/airQualityGuidance.js";

function formatMetric(value, decimals = 1) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "--";
  return Number.isInteger(value) ? String(value) : value.toFixed(decimals);
}

function formatHourLabel(isoString) {
  if (typeof isoString !== "string") return "--";
  const timePart = isoString.split("T")[1];
  return timePart ? timePart.slice(0, 5) : isoString;
}

function formatRetrievedTimestamp(isoString) {
  if (!isoString) return "--";
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? isoString : date.toLocaleString();
}

function getStatusBadgeProps(feedState) {
  switch (feedState.status) {
    case "loading":
      return { status: "loading", label: "Fetching Open-Meteo" };
    case "offline":
      return { status: "offline", label: "Offline" };
    case "error":
      return { status: "offline", label: "Feed Error" };
    case "ready":
      return {
        status: "online",
        label: feedState.data?.cached ? "Live (Cached)" : "Live Model Feed",
      };
    default:
      return { status: "neutral", label: "Unavailable" };
  }
}

export default function AirQualityOverview({
  selectedLocation,
  feedState,
  onRetry,
}) {
  const badge = getStatusBadgeProps(feedState);
  const data = feedState.data;
  const isLoading = feedState.status === "loading";

  const usAqi = data?.current?.indices?.usAqi;
  const europeanAqi = data?.current?.indices?.europeanAqi;
  const pm25 = data?.current?.pollutants?.pm2_5;
  const pm10 = data?.current?.pollutants?.pm10;

  const usBand = classifyUsAqi(usAqi?.value);
  const euBand = classifyEuropeanAqi(europeanAqi?.value);

  const hourlyForecast = Array.isArray(data?.forecast?.hourly)
    ? data.forecast.hourly.filter((_, idx) => idx % 3 === 0).slice(0, 8)
    : [];

  const coordinatesText =
    selectedLocation.latitude != null && selectedLocation.longitude != null
      ? `${selectedLocation.latitude.toFixed(2)}° N, ${selectedLocation.longitude.toFixed(2)}° E`
      : "No coordinates resolved";

  return (
    <Card
      id="aqi-overview-heading"
      title="Air Quality Overview"
      subtitle="Modeled atmospheric conditions and 24-hour outlook via Open-Meteo"
      icon={ActivityIcon}
      headerAction={<StatusBadge status={badge.status} label={badge.label} />}
    >
      <div className="space-y-5">
        {feedState.status === "loading" && !data && (
          <StateNotice
            variant="loading"
            title={`Fetching air quality data for ${selectedLocation.label}`}
            message="Requesting current atmospheric conditions and 24-hour forecast from Open-Meteo."
          />
        )}

        {feedState.status === "offline" && (
          <StateNotice
            variant="offline"
            title="Offline — unable to refresh air quality data"
            message={
              data
                ? "Showing previously loaded data while offline. Reconnect to fetch updated conditions."
                : "Reconnect to the internet to fetch Open-Meteo air quality data. Saved profile and offline indoor checklists remain available."
            }
            actionLabel="Retry"
            onAction={onRetry}
          />
        )}

        {feedState.status === "error" && (
          <StateNotice
            variant="error"
            title="Could not retrieve Open-Meteo air quality data"
            message={
              feedState.error ||
              "An upstream error occurred while fetching air quality data."
            }
            actionLabel="Try Again"
            onAction={onRetry}
          />
        )}

        {feedState.status === "unavailable" && (
          <StateNotice
            variant="unavailable"
            title="Location coordinates required"
            message={
              feedState.error ||
              "Select a city, search for a location, or grant browser location permission."
            }
          />
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                US AQI (US EPA Scale)
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                <MapPinIcon className="h-3.5 w-3.5 text-teal-700" />
                {selectedLocation.label}
              </span>
            </div>

            <div className="my-4">
              {isLoading && !data ? (
                <div
                  className="h-12 w-32 animate-pulse rounded-lg bg-slate-200"
                  aria-label="Loading US AQI"
                />
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-4xl font-bold tracking-tight text-slate-900">
                    {formatMetric(usAqi?.value, 0)}
                  </span>
                  {usBand ? (
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${usBand.tone}`}
                    >
                      {usBand.band}
                    </span>
                  ) : (
                    <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
                      Unavailable
                    </span>
                  )}
                </div>
              )}
              <p className="mt-2 text-xs text-slate-600">
                {usBand
                  ? usBand.guidance
                  : "Scale: US EPA Air Quality Index (0–500). Distinct from India's CPCB AQI."}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs">
              <span className="font-medium text-slate-600">
                European AQI (EAQI)
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900">
                  {formatMetric(europeanAqi?.value, 0)}
                </span>
                {euBand && (
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${euBand.tone}`}
                  >
                    {euBand.band}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Current PM2.5 (Modeled)
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatMetric(pm25?.value)}{" "}
                  <span className="text-xs font-medium text-slate-500">
                    {pm25?.unit || "μg/m³"}
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Current PM10 (Modeled)
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatMetric(pm10?.value)}{" "}
                  <span className="text-xs font-medium text-slate-500">
                    {pm10?.unit || "μg/m³"}
                  </span>
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="font-medium text-slate-500">Coordinates</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {coordinatesText}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Model Time</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {data?.current?.time
                    ? `${data.current.time.replace("T", " ")} (${data.timezoneAbbreviation})`
                    : "--"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Retrieved At</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {formatRetrievedTimestamp(data?.retrievedAt)}
                </dd>
              </div>
            </dl>

            <div className="flex items-start gap-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3.5 py-2.5 text-xs text-teal-950">
              <InfoIcon className="mt-0.5 h-4 w-4 text-teal-700" />
              <p className="leading-relaxed">
                <strong>Source &amp; Scale Disclosure:</strong> Values come from
                the <strong>Open-Meteo Air Quality API</strong> (Copernicus CAMS
                atmospheric model &amp; forecast), not a direct ground-level
                sensor or India CPCB monitor. Both US EPA AQI and European EAQI
                are labeled on their respective scales.
              </p>
            </div>
          </div>
        </div>

        {hourlyForecast.length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                24-Hour Modeled Forecast (3-Hour Intervals)
              </h3>
              <span className="text-xs text-slate-500">
                Timezone: {data?.timezone || "Auto"} · Atmospheric model forecast
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
              {hourlyForecast.map((slot) => {
                const slotUsBand = classifyUsAqi(slot.usAqi);
                return (
                  <div
                    key={slot.time}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <p className="font-mono font-semibold text-slate-900">
                      {formatHourLabel(slot.time)}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span className="text-slate-500">US AQI</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                          slotUsBand ? slotUsBand.tone : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {formatMetric(slot.usAqi, 0)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                      <span>PM2.5</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatMetric(slot.pm2_5)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-600">
                      <span>PM10</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {formatMetric(slot.pm10)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
