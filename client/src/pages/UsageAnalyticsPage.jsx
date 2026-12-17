import { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  Award,
  BarChart2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Globe,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import FilterToolbar from '../components/FilterToolbar';
import KpiCard from '../components/KpiCard';
import RequestVolumeChart from '../components/RequestVolumeChart';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { exportRecordsCsv } from '../utils/exportCsv';
import {
  formatCompactNumber,
  formatInteger,
  formatPercent,
  formatShortDate,
  formatUsd,
  isValidNumber,
} from '../utils/formatters';

const PIE_COLORS = [
  '#2563eb',
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
];

const PAGE_SIZE = 12;

export default function UsageAnalyticsPage({
  services,
  allRegions,
  selectedService,
  onServiceChange,
  selectedRegion,
  onRegionChange,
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
}) {
  const [page, setPage] = useState(1);

  const regionFilteredRecords = useMemo(() => {
    if (!selectedRegion) return records;
    return records.filter((r) => r?.region === selectedRegion);
  }, [records, selectedRegion]);

  useEffect(() => {
    setPage(1);
  }, [regionFilteredRecords.length, selectedService, selectedRegion, startDate, endDate]);

  const analytics = useMemo(() => {
    const byDateMap = new Map();
    const byServiceMap = new Map();
    const byRegionMap = new Map();

    let totalRequests = 0;
    let totalCostUsd = 0;

    for (const r of regionFilteredRecords) {
      const req = isValidNumber(r?.requests) ? r.requests : 0;
      const cost = isValidNumber(r?.cost_usd) && r.cost_usd >= 0 ? r.cost_usd : 0;

      totalRequests += req;
      totalCostUsd += cost;

      if (r?.date) {
        if (!byDateMap.has(r.date)) {
          byDateMap.set(r.date, { date: r.date, requests: 0, costUsd: 0 });
        }
        const d = byDateMap.get(r.date);
        d.requests += req;
        d.costUsd += cost;
      }

      if (r?.service) {
        if (!byServiceMap.has(r.service)) {
          byServiceMap.set(r.service, { service: r.service, requests: 0, costUsd: 0 });
        }
        const s = byServiceMap.get(r.service);
        s.requests += req;
        s.costUsd += cost;
      }

      if (r?.region) {
        if (!byRegionMap.has(r.region)) {
          byRegionMap.set(r.region, { region: r.region, requests: 0, costUsd: 0 });
        }
        const reg = byRegionMap.get(r.region);
        reg.requests += req;
        reg.costUsd += cost;
      }
    }

    const dailySeries = Array.from(byDateMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const serviceSeries = Array.from(byServiceMap.values())
      .map((s) => ({
        ...s,
        sharePct: totalRequests > 0 ? (s.requests / totalRequests) * 100 : 0,
      }))
      .sort((a, b) => b.requests - a.requests);
    const regionSeries = Array.from(byRegionMap.values()).sort(
      (a, b) => b.requests - a.requests
    );

    const avgDailyRequests =
      dailySeries.length > 0 ? totalRequests / dailySeries.length : 0;
    const highestDay =
      dailySeries.length > 0
        ? [...dailySeries].sort((a, b) => b.requests - a.requests)[0]
        : null;
    const topService = serviceSeries[0] || null;

    // When no region filter is active, prefer backend totalRequests/totalCostUsd directly
    const resolvedTotalRequests =
      !selectedRegion && isValidNumber(metrics?.totalRequests)
        ? metrics.totalRequests
        : totalRequests;
    const resolvedTotalCost =
      !selectedRegion && isValidNumber(metrics?.totalCostUsd)
        ? metrics.totalCostUsd
        : totalCostUsd;

    return {
      totalRequests: resolvedTotalRequests,
      totalCostUsd: resolvedTotalCost,
      avgDailyRequests,
      highestDay,
      topService,
      dailySeries,
      serviceSeries,
      regionSeries,
    };
  }, [regionFilteredRecords, selectedRegion, metrics]);

  const totalPages = Math.max(1, Math.ceil(regionFilteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = regionFilteredRecords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const isEmpty =
    !loading && !error && !dateError && metrics && regionFilteredRecords.length === 0;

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
        onResetFilters={() => {
          onResetFilters();
          onRegionChange('');
        }}
        onRefresh={onRefresh}
        onExportCsv={() =>
          exportRecordsCsv(regionFilteredRecords, 'usage-analytics.csv')
        }
        canExport={!loading && regionFilteredRecords.length > 0}
        refreshing={refreshing}
        disabled={loading && services.length === 0}
      />

      {/* Region Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative inline-flex items-center">
          <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
          <select
            id="region-filter"
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => onRegionChange(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg pl-8 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
          >
            <option value="">All Regions</option>
            {allRegions.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5" />
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          {regionFilteredRecords.length.toLocaleString('en-US')} matching records
          {selectedRegion ? ` in ${selectedRegion}` : ''}
        </span>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={onRefresh} />
      ) : loading && !metrics ? (
        <LoadingState />
      ) : isEmpty ? (
        <EmptyState
          onReset={() => {
            onResetFilters();
            onRegionChange('');
          }}
        />
      ) : (
        <>
          {/* 5 Usage KPIs */}
          <section
            aria-label="Usage KPIs"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4"
          >
            <KpiCard
              title="Total Requests"
              value={formatCompactNumber(analytics.totalRequests)}
              description={`${formatInteger(analytics.totalRequests)} total`}
              icon={Activity}
              accent="blue"
            />
            <KpiCard
              title="Avg Daily Requests"
              value={formatCompactNumber(analytics.avgDailyRequests)}
              description={`Across ${analytics.dailySeries.length} active days`}
              icon={BarChart2}
              accent="blue"
            />
            <KpiCard
              title="Highest Usage Day"
              value={
                analytics.highestDay
                  ? formatShortDate(analytics.highestDay.date)
                  : '—'
              }
              description={
                analytics.highestDay
                  ? `${formatInteger(analytics.highestDay.requests)} requests`
                  : undefined
              }
              icon={Calendar}
              accent="amber"
            />
            <KpiCard
              title="Top Service"
              value={analytics.topService?.service || '—'}
              description={
                analytics.topService
                  ? `${formatPercent(analytics.topService.sharePct)} of traffic`
                  : undefined
              }
              icon={Award}
              accent="green"
            />
            <KpiCard
              title="Total Valid Cost"
              value={formatUsd(analytics.totalCostUsd)}
              description="Negative cost records excluded"
              icon={DollarSign}
              accent="green"
            />
          </section>

          {/* Viz 1 & 4: Daily Request Volume + Daily Cost Trend */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <RequestVolumeChart
              records={regionFilteredRecords}
              totalRequests={analytics.totalRequests}
              selectedService={selectedService}
              dateRangeLabel={dateRangeLabel}
              loading={loading}
            />

            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Daily Cost Trend
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Valid daily spend in USD (negative costs excluded)
                  </p>
                </div>
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                  USD
                </span>
              </div>

              <div className="w-full h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics.dailySeries}
                    margin={{ top: 8, right: 12, left: -2, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="costAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.01} />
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
                      tickFormatter={(v) => `$${Math.round(v)}`}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip
                      formatter={(v) => [formatUsd(v), 'Daily Cost']}
                      labelFormatter={(l) => `${formatShortDate(l)} (${l})`}
                    />
                    <Area
                      type="monotone"
                      dataKey="costUsd"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#costAreaFill)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Viz 2, 3, 5: Requests by Service + Requests by Region + Usage Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-sm font-semibold text-slate-900">
                Requests by Service
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-4">
                Total requests per service
              </p>
              <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.serviceSeries}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      tickFormatter={formatCompactNumber}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="service"
                      width={96}
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip formatter={(v) => [formatInteger(v), 'Requests']} />
                    <Bar
                      dataKey="requests"
                      fill="#2563eb"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-sm font-semibold text-slate-900">
                Requests by Region
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-4">
                Traffic volume across deployment regions
              </p>
              <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.regionSeries}
                    margin={{ top: 8, right: 12, left: -8, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="region"
                      angle={-20}
                      textAnchor="end"
                      interval={0}
                      height={48}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatCompactNumber}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip formatter={(v) => [formatInteger(v), 'Requests']} />
                    <Bar
                      dataKey="requests"
                      fill="#4f46e5"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-sm font-semibold text-slate-900">
                Service Usage Distribution
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-2">
                Share of total request volume
              </p>
              <div className="w-full h-[175px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.serviceSeries}
                      dataKey="requests"
                      nameKey="service"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={72}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {analytics.serviceSeries.map((entry, idx) => (
                        <Cell
                          key={entry.service}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, name, props) => [
                        `${formatInteger(v)} (${formatPercent(props?.payload?.sharePct)})`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                {analytics.serviceSeries.map((entry, idx) => (
                  <div key={entry.service} className="flex items-center justify-between gap-1 truncate">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate">{entry.service}</span>
                    </span>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {formatPercent(entry.sharePct, 1)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Detailed Usage Table */}
          <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Detailed Usage Records
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Date, service, region, volume, error rate, and cost breakdown
                </p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {regionFilteredRecords.length} records
              </span>
            </div>

            <div className="overflow-x-auto border-t border-slate-200/80">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 font-medium">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3">Region</th>
                    <th className="px-5 py-3 text-right">Requests</th>
                    <th className="px-5 py-3 text-right">Errors</th>
                    <th className="px-5 py-3 text-right">Error Rate</th>
                    <th className="px-5 py-3 text-right">Cost (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {visibleRows.map((row, idx) => {
                    const validReq = isValidNumber(row?.requests) && row.requests > 0;
                    const validErr = isValidNumber(row?.errors);
                    const errorRate =
                      validReq && validErr
                        ? (row.errors / row.requests) * 100
                        : validErr && row.errors === 0
                        ? 0
                        : null;
                    const isNegCost =
                      isValidNumber(row?.cost_usd) && row.cost_usd < 0;

                    return (
                      <tr
                        key={`${row?.date}-${row?.service}-${idx}`}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-5 py-3 whitespace-nowrap tabular-nums text-slate-600">
                          {row?.date || '—'}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap font-medium text-slate-900">
                          {row?.service || '—'}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap text-slate-600">
                          {row?.region || '—'}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">
                          {formatInteger(row?.requests)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">
                          {formatInteger(row?.errors)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">
                          {formatPercent(errorRate)}
                        </td>
                        <td
                          className={`px-5 py-3 text-right whitespace-nowrap tabular-nums ${
                            isNegCost ? 'text-amber-700 font-medium' : ''
                          }`}
                        >
                          {formatUsd(row?.cost_usd)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {regionFilteredRecords.length > PAGE_SIZE && (
              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, regionFilteredRecords.length)} of{' '}
                  {regionFilteredRecords.length}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous usage page"
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 tabular-nums font-medium text-slate-700">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next usage page"
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
