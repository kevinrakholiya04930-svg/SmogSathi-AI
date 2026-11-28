export default function Card({
  id,
  title,
  subtitle,
  icon: Icon,
  headerAction = null,
  className = "",
  children,
}) {
  return (
    <section
      aria-labelledby={id}
      className={`scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <h2
              id={id}
              className="scroll-mt-36 text-base font-semibold tracking-tight text-slate-900 sm:text-lg"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>
            )}
          </div>
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}
