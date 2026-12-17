export default function KpiCard({
  title,
  value,
  description,
  icon: Icon,
  accent = 'blue',
  pill,
}) {
  const iconColors = {
    blue: 'text-blue-600 bg-blue-50',
    green: 'text-emerald-600 bg-emerald-50',
    amber: 'text-amber-600 bg-amber-50',
    red: 'text-red-600 bg-red-50',
    slate: 'text-slate-600 bg-slate-100',
  }[accent] || 'text-blue-600 bg-blue-50';

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300/90 transition-all">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        {Icon && (
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconColors}`}>
            <Icon className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
          {value}
        </span>
        {pill}
      </div>

      {description && (
        <p className="mt-2 text-xs text-slate-400 leading-snug">{description}</p>
      )}
    </div>
  );
}
