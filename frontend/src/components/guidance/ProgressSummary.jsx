import { CheckSquareIcon } from "../common/Icons.jsx";

export default function ProgressSummary({
  recommendations,
  completedActionIds,
  profileConfigured,
  onClearProgress,
}) {
  const totalCount = recommendations.length;
  const activeCompletedCount = recommendations.filter((item) =>
    completedActionIds.includes(item.id)
  ).length;
  const percentage =
    totalCount > 0 ? Math.round((activeCompletedCount / totalCount) * 100) : 0;

  return (
    <section
      aria-labelledby="progress-summary-heading"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CheckSquareIcon className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="progress-summary-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Daily Progress Summary
            </h2>
            <p className="text-xs text-slate-600">
              {profileConfigured
                ? `${activeCompletedCount} of ${totalCount} personalized actions completed (${percentage}%)`
                : "Configure your household profile to track daily low-emission actions."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {profileConfigured && totalCount > 0 && (
            <div className="flex items-center gap-2.5">
              <div
                role="progressbar"
                aria-label="Daily action completion progress"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-200 sm:w-36"
              >
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-200"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-teal-900">
                {activeCompletedCount}/{totalCount}
              </span>
            </div>
          )}

          {activeCompletedCount > 0 && (
            <button
              type="button"
              onClick={onClearProgress}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Reset Progress
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
