import { Inbox, RotateCcw } from 'lucide-react';

export default function EmptyState({ onReset }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 text-center">
      <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
        <Inbox className="w-5 h-5" />
      </div>
      <h2 className="text-sm font-semibold text-slate-900">
        No matching records found
      </h2>
      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
        No usage records matched your selected service and date range. Try widening the dates or resetting filters.
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
          <span>Reset filters</span>
        </button>
      )}
    </div>
  );
}
