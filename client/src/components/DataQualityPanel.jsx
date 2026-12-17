import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldCheck,
} from 'lucide-react';

function classifyNote(note) {
  const lower = String(note).toLowerCase();
  if (
    lower.includes('negative') ||
    lower.includes('null') ||
    lower.includes('questionable') ||
    lower.includes('skipped')
  ) {
    return 'warning';
  }
  return 'info';
}

export default function DataQualityPanel({ notes }) {
  const [expanded, setExpanded] = useState(true);
  const items = Array.isArray(notes) ? notes : [];

  if (items.length === 0) return null;

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Data Quality Observations
            </h2>
            <p className="text-[11px] text-slate-400">
              {items.length} automated dataset checks reported by backend
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
          <span>{expanded ? 'Collapse' : 'Expand'}</span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-5 pb-4 pt-1 border-t border-slate-100">
          <ul className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2">
            {items.map((note, idx) => {
              const isWarning = classifyNote(note) === 'warning';
              return (
                <li
                  key={idx}
                  className={`flex items-start gap-2 rounded-lg px-3 py-2 border text-xs ${
                    isWarning
                      ? 'bg-amber-50/70 border-amber-200/70 text-amber-900'
                      : 'bg-slate-50 border-slate-200/70 text-slate-700'
                  }`}
                >
                  {isWarning ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{note}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
