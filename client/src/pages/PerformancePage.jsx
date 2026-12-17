import { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronRight,
  Gauge,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import FilterToolbar from '../components/FilterToolbar';
import KpiCard from '../components/KpiCard';
import ErrorRateChart from '../components/ErrorRateChart';
import LatencyChart from '../components/LatencyChart';
import ServiceStatusBadge from '../components/ServiceStatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { exportRecordsCsv } from '../utils/exportCsv';
import {
  formatCompactNumber,
  formatInteger,
  formatLatencyMs,
  formatPercent,
  formatShortDate,
  getServiceStatus,
  isValidNumber,
} from '../utils/formatters';

function DailyErrorTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-slate-900">
        {formatShortDate(label)} ({label})
      </p>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span>Error Rate</span>
        <span className="font-semibold text-red-600 tabular-nums">
          {formatPercent(row?.errorRatePct)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-500">
        <span>Errors</span>
        <span className="tabular-nums">{formatInteger(row?.errors)}</span>
      </div>
    </div>
  );
}

function VolumeVsErrorTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-slate-900">
        {row?.service} · {row?.date}
      </p>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span>Requests</span>
        <span className="tabular-nums font-medium">{formatInteger(row?.requests)}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span>Errors</span>
        <span className="tabular-nums font-semibold text-red-600">
          {formatInteger(row?.errors)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-500">
        <span>Error Rate</span>
        <span className="tabular-nums">{formatPercent(row?.errorRatePct)}</span>
      </div>
    </div>
  );
}

export default function PerformancePage({
  services,
  selectedService,
  onServiceChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  datasetBounds,
  dateError,
  onResetFilters,
  onRefresh,
  refreshing,
  loading,
  error,
  metrics,
  records,
  dateRangeLabel,
  onOpenService,
}) {
  const [sortBy, setSortBy] = useState('errorRatePct');

  const perService = Array.isArray(metrics?.perService) ? metrics.perService : [];

  const summary = useMemo(() => {
    if (perService.length === 0) {
      return { highestError: null, highestLatency: null, lowestError: null };
    }
    const byErrDesc = [...perService].sort((a, b) => b.errorRatePct - a.errorRatePct);
    const byLatDesc = [...perService].sort((a, b) => b.avgP95Ms - a.avgP95Ms);
    return {
      highestError: byErrDesc[0],
      lowestError: byErrDesc[byErrDesc.length - 1],
      highestLatency: byLatDesc[0],
    };
  }, [perService]);

  const dailyErrorTrend = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      if (typeof r?.date !== 'string') continue;
      if (!map.has(r.date)) {
        map.set(r.date, { date: r.date, requests: 0, errors: 0 });
      }
      const entry = map.get(r.date);
      entry.requests += isValidNumber(r.requests) ? r.requests : 0;
      entry.errors += isValidNumber(r.errors) ? r.errors : 0;
    }
    return Array.from(map.values())
      .map((d) => ({
        ...d,
        errorRatePct: d.requests > 0 ? (d.errors / d.requests) * 100 : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [records]);

  const scatterData = useMemo(() => {
    return records
      .filter((r) => isValidNumber(r?.requests) && isValidNumber(r?.errors))
      .map((r) => ({
        service: r.service,
        date: r.date,
        requests: r.requests,
        errors: r.errors,
        errorRatePct: r.requests > 0 ? (r.errors / r.requests) * 100 : 0,
      }));
  }, [records]);

  const rankedServices = useMemo(() => {
    return [...perService].sort((a, b) => (b?.[sortBy] ?? 0) - (a?.[sortBy] ?? 0));
  }, [perService, sortBy]);

  const hasValidP95 = records.some((r) => isValidNumber(r?.p95_ms));
  const isEmpty = !loading && !error && !dateError && metrics && records.length === 0;

  return (
    <div className="space-y-5">
      <FilterToolbar
        services={services}
        selectedService={selectedService}
        onServiceChange={onServiceChange}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={onStartDateChange}
        onEndDateChange={onEndDateChange}
        minDate={datasetBounds.minDate}
        maxDate={datasetBounds.maxDate}
        dateError={dateError}
        onResetFilters={onResetFilters}
        onRefresh={onRefresh}
        onExportCsv={() => exportRecordsCsv(records, 'service-performance.csv')}
        canExport={!loading && records.length > 0}
        refreshing={refreshing}
        disabled={loading && services.length === 0}
      />

      {error ? (
        <ErrorState message={error} onRetry={onRefresh} />
      ) : loading && !metrics ? (
        <LoadingState />
      ) : isEmpty ? (
        <EmptyState onReset={onResetFilters} />
      ) : (
        <>
          {/* Performance Summary KPIs */}
          <section
            aria-label="Performance summary"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
          >
            <KpiCard
              title="Highest Error-Rate Service"
              value={summary.highestError?.service || '—'}
              description={
                summary.highestError
                  ? `${formatPercent(summary.highestError.errorRatePct)} across ${formatCompactNumber(summary.highestError.totalRequests)} req`
                  : undefined
              }
              icon={AlertTriangle}
              accent="red"
            />
            <KpiCard
              title="Highest P95 Latency Service"
              value={summary.highestLatency?.service || '—'}
              description={
                summary.highestLatency
                  ? `${formatLatencyMs(summary.highestLatency.avgP95Ms)} average P95`
                  : undefined
              }
              icon={Gauge}
              accent="amber"
            />
            <KpiCard
              title="Lowest Error-Rate Service"
              value={summary.lowestError?.service || '—'}
              description={
                summary.lowestError
                  ? `${formatPercent(summary.lowestError.errorRatePct)} across ${formatCompactNumber(summary.lowestError.totalRequests)} req`
                  : undefined
              }
              icon={CheckCircle2}
              accent="green"
            />
            <KpiCard
              title="Avg P95 Latency (Selection)"
              value={
                hasValidP95 && isValidNumber(metrics?.avgP95Ms)
                  ? formatLatencyMs(metrics.avgP95Ms)
                  : '—'
              }
              description="Across all valid records in selected scope"
              icon={TrendingUp}
              accent="blue"
            />
          </section>

          {/* Charts Row 1: Error rate by service + P95 latency by service */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <ErrorRateChart perService={perService} loading={loading} />
            <LatencyChart
              perService={perService}
              dateRangeLabel={dateRangeLabel}
              loading={loading}
            />
          </div>

          {/* Charts Row 2: Daily error trends + Request volume vs errors */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Daily Error Rate Trend
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Daily aggregated error percentage (%) across selected scope
                </p>
              </div>

              <div className="w-full h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={dailyErrorTrend}
                    margin={{ top: 8, right: 12, left: -6, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dailyErrFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatShortDate}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      minTickGap={22}
                    />
                    <YAxis
                      tickFormatter={(v) => `${Number(v).toFixed(2)}%`}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip content={<DailyErrorTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="errorRatePct"
                      stroke="#ef4444"
                      strokeWidth={2}
                      fill="url(#dailyErrFill)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Request Volume vs. Errors
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Daily request volume plotted against failed request count
                </p>
              </div>

              <div className="w-full h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 8, right: 16, left: -4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="requests"
                      name="Requests"
                      tickFormatter={formatCompactNumber}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="number"
                      dataKey="errors"
                      name="Errors"
                      tickFormatter={formatCompactNumber}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={50}
                    />
                    <ZAxis range={[36, 36]} />
                    <Tooltip content={<VolumeVsErrorTooltip />} />
                    <Scatter
                      data={scatterData}
                      fill="#3b82f6"
                      fillOpacity={0.7}
                      isAnimationActive={false}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Performance Ranking Table */}
          <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Performance Ranking
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any service to open its detail view
                </p>
              </div>

              <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSortBy('errorRatePct')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    sortBy === 'errorRatePct'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Highest Error Rate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('avgP95Ms')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    sortBy === 'avgP95Ms'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Highest Latency</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border-t border-slate-200/80">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 font-medium">
                  <tr>
                    <th className="px-5 py-3">Rank</th>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3 text-right">Requests</th>
                    <th className="px-5 py-3 text-right">Errors</th>
                    <th className="px-5 py-3 text-right">Error Rate</th>
                    <th className="px-5 py-3 text-right">P95 Latency</th>
                    <th className="px-5 py-3">Performance Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {rankedServices.map((svc, idx) => {
                    const status = getServiceStatus(svc.errorRatePct, svc.avgP95Ms);
                    return (
                      <tr
                        key={svc.service}
                        onClick={() => onOpenService(svc.service)}
                        className="cursor-pointer hover:bg-blue-50/40 transition-colors"
                      >
                        <td className="px-5 py-3 font-semibold text-slate-500 tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {svc.service}
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums">
                          {formatInteger(svc.totalRequests)}
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums">
                          {formatInteger(svc.totalErrors)}
                        </td>
                        <td
                          className={`px-5 py-3 text-right tabular-nums font-medium ${
                            svc.errorRatePct >= 1.0
                              ? 'text-red-600'
                              : svc.errorRatePct >= 0.5
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                          }`}
                        >
                          {formatPercent(svc.errorRatePct)}
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums">
                          {isValidNumber(svc.avgP95Ms)
                            ? formatLatencyMs(svc.avgP95Ms)
                            : '—'}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <ServiceStatusBadge status={status} />
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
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
          </section>
        </>
      )}
    </div>
  );
}
