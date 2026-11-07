// Shared card shell for the analytics charts
export default function ChartShell({ title, subtitle, children, footer }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
        {subtitle && <span className="text-[11px] text-slate-500">{subtitle}</span>}
      </div>
      <div className="mt-3 h-[210px] w-full sm:h-[240px]">{children}</div>
      {footer && <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{footer}</p>}
    </div>
  );
}