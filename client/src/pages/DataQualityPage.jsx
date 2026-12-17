import {
  AlertTriangle,
  CheckCircle2,
  CopyMinus,
  Database,
  DollarSign,
  FileWarning,
  Gauge,
  Info,
  ShieldAlert,
  Type,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { formatInteger } from '../utils/formatters';

const PROCESSING_EXPLANATIONS = [
  {
    title: 'Exact Duplicate Removal',
    detail:
      'Exact byte-identical duplicate rows inflate request, error, and cost totals. On startup, loadData() hashes each normalized record and discards only exact duplicates (1 duplicate payments-api record on 2026-10-12), preserving distinct records that happen to share a date.',
  },
  {
    title: 'In-Memory Service Name Normalization',
    detail:
      'Service names are normalized to lowercase in memory (converting "Payments-API" on 2026-10-19 to "payments-api") so filtering, grouping, and per-service metrics do not split one service across mixed-case keys, without altering the source JSON file.',
  },
  {
    title: 'Null P95 Latency Exclusion',
    detail:
      'Two daily records (media-resize on 2026-10-05 and auth-api on 2026-10-15) report p95_ms as null. Rather than substituting 0 ms—which would artificially lower latency—computeMetrics() excludes null p95_ms values from averages while keeping those rows in request and cost totals.',
  },
  {
    title: 'Negative Cost Exclusion',
    detail:
      'One record (search on 2026-10-09) has cost_usd = -130.28. computeMetrics() increments invalidCostCount and excludes negative cost values from totalCostUsd so refunds or corrupted entries do not understate infrastructure spend, while preserving the row for auditability.',
  },
  {
    title: 'Preserved Ledger Date Anomaly',
    detail:
      'The ledger service exhibits a questionable date sequence around 2026-10-25 and 2026-10-26. Because the true source timestamp cannot be inferred reliably from the static snapshot, the backend preserves these records unmodified and surfaces a data-quality warning.',
  },
];

export default function DataQualityPage({
  metrics,
  loading,
  error,
  onRetry,
}) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading && !metrics) return <LoadingState />;

  const dq = metrics?.dataQuality || {};
  const summary = dq.summary || {};
  const issues = Array.isArray(dq.issues) ? dq.issues : [];
  const notes = Array.isArray(dq.notes) ? dq.notes : [];

  return (
    <div className="space-y-5">
      {/* Honest Data Status Notice */}
      <div className="bg-amber-50/80 border border-amber-200/90 rounded-xl px-4 py-3.5 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 leading-relaxed">
          <span className="font-semibold">Dataset contains known anomalies:</span>{' '}
          Startup processing normalizes service casing and removes exact duplicates in memory, while questionable records (null latencies, negative cost, and the October 25–26 ledger entry) remain preserved in the dataset for transparency.
        </div>
      </div>

      {/* Quality Summary KPIs */}
      <section
        aria-label="Data quality summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4"
      >
        <KpiCard
          title="Original Records"
          value={formatInteger(summary.originalRecordCount)}
          description="Raw rows in JSON file"
          icon={Database}
          accent="blue"
        />
        <KpiCard
          title="After Deduplication"
          value={formatInteger(summary.deduplicatedRecordCount)}
          description="Active records loaded"
          icon={CheckCircle2}
          accent="green"
        />
        <KpiCard
          title="Duplicates Removed"
          value={formatInteger(summary.duplicatesRemoved)}
          description="Exact duplicate rows"
          icon={CopyMinus}
          accent="blue"
        />
        <KpiCard
          title="Invalid Cost Count"
          value={formatInteger(summary.negativeCostCount)}
          description="Negative cost_usd values"
          icon={DollarSign}
          accent="amber"
        />
        <KpiCard
          title="Missing P95 Count"
          value={formatInteger(summary.nullP95Count)}
          description="Null p95_ms records"
          icon={Gauge}
          accent="amber"
        />
        <KpiCard
          title="Names Normalized"
          value={formatInteger(summary.caseNormalizedCount)}
          description="Mixed-case service names"
          icon={Type}
          accent="blue"
        />
      </section>

      {/* Issue Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Detected Data-Quality Issues ({issues.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Issues captured directly during backend dataset ingestion
            </p>
          </div>
          <FileWarning className="w-4 h-4 text-amber-500 shrink-0" />
        </div>

        <div className="overflow-x-auto border-t border-slate-200/80">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 font-medium">
              <tr>
                <th className="px-5 py-3">Issue</th>
                <th className="px-5 py-3">Affected Service</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Observed Value</th>
                <th className="px-5 py-3">Processing Treatment</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {issues.map((item) => {
                const isWarning = item.severity === 'warning';
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {isWarning ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        )}
                        <span>{item.issue}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap font-medium text-slate-800">
                      {item.service}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap tabular-nums text-slate-600">
                      {item.date}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap tabular-nums text-slate-700 font-mono text-[11px]">
                      {item.observedValue}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 min-w-[240px]">
                      {item.treatment}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                          isWarning
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quality Explanation & Backend Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <section className="xl:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Processing Decisions &amp; Methodology
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              How the backend handles anomalies without mutating source records
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PROCESSING_EXPLANATIONS.map((exp) => (
              <div
                key={exp.title}
                className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5"
              >
                <h3 className="text-xs font-semibold text-slate-900">
                  {exp.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {exp.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Backend Quality Notes
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Verbatim notes emitted by <code className="text-slate-600">/api/metrics</code>
            </p>
          </div>

          <ul className="space-y-2">
            {notes.map((note, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-2.5 text-xs text-slate-700"
              >
                <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{note}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
