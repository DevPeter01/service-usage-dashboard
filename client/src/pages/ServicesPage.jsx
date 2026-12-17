import { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  ChevronRight,
  DollarSign,
  Search,
  Server,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import ServiceStatusBadge from '../components/ServiceStatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import {
  formatInteger,
  formatLatencyMs,
  formatPercent,
  formatUsd,
  getErrorRateStatus,
  getServiceStatus,
  isValidNumber,
} from '../utils/formatters';

const SORT_OPTIONS = [
  { key: 'totalRequests', label: 'Requests' },
  { key: 'totalErrors', label: 'Errors' },
  { key: 'errorRatePct', label: 'Error Rate' },
  { key: 'avgP95Ms', label: 'Latency' },
  { key: 'totalCostUsd', label: 'Cost' },
];

export default function ServicesPage({
  metrics,
  loading,
  error,
  onRetry,
  onOpenService,
  globalSearch,
}) {
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState('totalRequests');
  const [sortDir, setSortDir] = useState('desc');

  const query = (localSearch || globalSearch || '').trim().toLowerCase();
  const perService = Array.isArray(metrics?.perService) ? metrics.perService : [];

  const rows = useMemo(() => {
    const filtered = query
      ? perService.filter((s) => s.service.toLowerCase().includes(query))
      : perService;

    return [...filtered].sort((a, b) => {
      const av = a?.[sortBy] ?? 0;
      const bv = b?.[sortBy] ?? 0;
      return sortDir === 'asc' ? av - bv : bv - av;
    });
  }, [perService, query, sortBy, sortDir]);

  const handleSort = (key) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir('desc');
    }
  };

  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading && !metrics) return <LoadingState />;

  const errorStatus = getErrorRateStatus(metrics?.errorRatePct);

  return (
    <div className="space-y-5">
      {/* Summary KPIs */}
      <section
        aria-label="Service directory summary"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <KpiCard
          title="Total Services"
          value={formatInteger(perService.length)}
          description="Active canonical services in catalog"
          icon={Server}
          accent="blue"
        />
        <KpiCard
          title="Total Requests"
          value={formatInteger(metrics?.totalRequests)}
          description="Combined requests across all services"
          icon={Activity}
          accent="blue"
        />
        <KpiCard
          title="Combined Error Rate"
          value={formatPercent(metrics?.errorRatePct)}
          description="Aggregated failure share"
          icon={AlertTriangle}
          accent={
            errorStatus === 'Critical'
              ? 'red'
              : errorStatus === 'Warning'
              ? 'amber'
              : 'green'
          }
          pill={<ServiceStatusBadge status={errorStatus} />}
        />
        <KpiCard
          title="Total Valid Cost"
          value={formatUsd(metrics?.totalCostUsd)}
          description="Combined valid spend (negative costs excluded)"
          icon={DollarSign}
          accent="green"
        />
      </section>

      {/* Directory Controls & Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              All Services ({rows.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any service row to inspect regional breakdown and daily records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter services by name…"
                aria-label="Search services by name"
                className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1">
              {SORT_OPTIONS.map((opt) => {
                const active = sortBy === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSort(opt.key)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <ArrowUpDown className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-500 border-t border-slate-100">
            No services match "{query}".
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-200/80">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 font-medium">
                <tr>
                  <th scope="col" className="px-5 py-3">Status</th>
                  <th scope="col" className="px-5 py-3">Service</th>
                  <th scope="col" className="px-5 py-3 text-right">Total Requests</th>
                  <th scope="col" className="px-5 py-3 text-right">Total Errors</th>
                  <th scope="col" className="px-5 py-3 text-right">Error Rate</th>
                  <th scope="col" className="px-5 py-3 text-right">Avg P95 Latency</th>
                  <th scope="col" className="px-5 py-3 text-right">Total Cost</th>
                  <th scope="col" className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rows.map((svc) => {
                  const status = getServiceStatus(svc.errorRatePct, svc.avgP95Ms);
                  return (
                    <tr
                      key={svc.service}
                      onClick={() => onOpenService(svc.service)}
                      className="cursor-pointer hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <ServiceStatusBadge status={status} variant="dot" />
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap font-semibold text-slate-900">
                        {svc.service}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                        {formatInteger(svc.totalRequests)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                        {formatInteger(svc.totalErrors)}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right whitespace-nowrap tabular-nums font-medium ${
                          svc.errorRatePct >= 1.0
                            ? 'text-red-600'
                            : svc.errorRatePct >= 0.5
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {formatPercent(svc.errorRatePct)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                        {isValidNumber(svc.avgP95Ms)
                          ? formatLatencyMs(svc.avgP95Ms)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums font-medium text-slate-800">
                        {formatUsd(svc.totalCostUsd)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                          <span>Inspect</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
