import { LeafIcon } from "../common/Icons.jsx";

const PRIORITY_STYLES = {
  critical: "border-rose-300 bg-rose-100 text-rose-950",
  high: "border-amber-300 bg-amber-100 text-amber-950",
  medium: "border-teal-200 bg-teal-50 text-teal-900",
  low: "border-slate-200 bg-slate-100 text-slate-700",
};

const PRIORITY_LABELS = {
  critical: "Critical Priority",
  high: "High Priority",
  medium: "Medium Priority",
  low: "Low Priority",
};

export default function RecommendationCard({
  recommendation,
  checkable = false,
  checked = false,
  onToggle,
}) {
  const priorityStyle =
    PRIORITY_STYLES[recommendation.priority] || PRIORITY_STYLES.medium;
  const priorityLabel =
    PRIORITY_LABELS[recommendation.priority] || recommendation.priority;

  const isQuantitative =
    recommendation.benefitType === "quantitative_estimate";

  return (
    <article
      className={`rounded-xl border p-4 transition-colors ${
        checked
          ? "border-teal-200 bg-teal-50/40"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        {checkable && (
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle?.(recommendation.id)}
            aria-label={`Mark "${recommendation.title}" as completed`}
            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
        )}

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${priorityStyle}`}
              >
                {priorityLabel}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {recommendation.categoryLabel}
              </span>
            </div>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              {isQuantitative ? "Quantitative Estimate" : "Qualitative Benefit"}
            </span>
          </div>

          <div>
            <h3
              className={`text-sm font-semibold ${
                checked ? "text-slate-600 line-through" : "text-slate-900"
              }`}
            >
              {recommendation.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-800">
              <strong className="text-slate-900">Action: </strong>
              {recommendation.action}
            </p>
          </div>

          <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            <p>
              <strong className="text-slate-900">Why it fits: </strong>
              {recommendation.relevance}
            </p>
            <p className="flex items-start gap-1.5">
              <LeafIcon className="mt-0.5 h-3.5 w-3.5 text-teal-700" />
              <span>
                <strong className="text-slate-900">Expected benefit: </strong>
                {recommendation.expectedBenefit}
              </span>
            </p>
            {recommendation.calculationNote && (
              <p className="border-t border-slate-200/80 pt-1.5 text-[11px] text-slate-600">
                <strong className="text-slate-800">Assumptions: </strong>
                {recommendation.calculationNote}
              </p>
            )}
            <p className="border-t border-slate-200/80 pt-1.5">
              <strong className="text-slate-900">If unavailable: </strong>
              {recommendation.alternative}
            </p>
          </div>

          <p className="font-mono text-[11px] text-slate-500">
            Trigger: {recommendation.trigger}
          </p>
        </div>
      </div>
    </article>
  );
}
