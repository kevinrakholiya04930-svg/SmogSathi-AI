import Card from "../common/Card.jsx";
import { ShieldAlertIcon } from "../common/Icons.jsx";
import {
  POLLUTANT_DEFINITIONS,
  US_AQI_SCALE,
} from "../../data/airQualityGuidance.js";

function formatConcentration(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "--";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function PollutantBreakdown({ feedStatus, airQualityData }) {
  const isLoading = feedStatus === "loading" && !airQualityData;
  const pollutantsMap = airQualityData?.current?.pollutants || {};

  return (
    <Card
      id="pollutants-heading"
      title="Pollution Severity & Pollutant Breakdown"
      subtitle="US EPA AQI severity scale and modeled surface pollutant concentrations"
      icon={ShieldAlertIcon}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            US EPA AQI Reference Bands (0–500)
          </h3>
          <span className="text-xs text-slate-500">
            Distinct from India&apos;s CPCB AQI and European EAQI
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {US_AQI_SCALE.map((tier) => (
            <div
              key={tier.band}
              className={`rounded-xl border p-2.5 ${tier.tone}`}
            >
              <div className="flex items-center justify-between gap-1 text-xs font-bold">
                <span>{tier.band}</span>
                <span>{tier.range}</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug opacity-90">
                {tier.guidance}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tracked Pollutants (Open-Meteo CAMS Model)
          </h3>
          <p className="text-xs text-slate-500">
            Missing upstream values appear as -- rather than estimated numbers.
          </p>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {POLLUTANT_DEFINITIONS.map((pollutant) => {
            const reading = pollutantsMap[pollutant.apiKey];
            const displayValue = formatConcentration(reading?.value);
            const unit = reading?.unit || pollutant.unit;
            const hasValue = displayValue !== "--";

            return (
              <article
                key={pollutant.code}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {pollutant.code}
                      </h4>
                      <p className="text-xs text-slate-600">{pollutant.name}</p>
                    </div>

                    {isLoading ? (
                      <div className="h-6 w-16 animate-pulse rounded bg-slate-200" />
                    ) : (
                      <span
                        className={`rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold ${
                          hasValue
                            ? "border-teal-200 bg-white text-slate-900"
                            : "border-slate-200 bg-white text-slate-500"
                        }`}
                      >
                        {displayValue} {unit}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">Sources: </span>
                    {pollutant.sources}
                  </p>
                </div>

                <p className="mt-2 border-t border-slate-200/80 pt-2 text-xs leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800">Impact: </span>
                  {pollutant.healthImpact}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
