export default function ServiceStatusBadge({ status, variant = 'pill' }) {
  const styles = {
    Healthy: {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      text: 'text-emerald-700',
      dot: 'bg-emerald-500',
    },
    Warning: {
      pill: 'bg-amber-50 text-amber-700 border-amber-200/80',
      text: 'text-amber-700',
      dot: 'bg-amber-500',
    },
    Critical: {
      pill: 'bg-red-50 text-red-700 border-red-200/80',
      text: 'text-red-700',
      dot: 'bg-red-500',
    },
  }[status] || {
    pill: 'bg-slate-100 text-slate-600 border-slate-200',
    text: 'text-slate-600',
    dot: 'bg-slate-400',
  };

  if (variant === 'dot') {
    return (
      <span className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${styles.text}`}>
        <span className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`} />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${styles.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />
      <span>{status}</span>
    </span>
  );
}
