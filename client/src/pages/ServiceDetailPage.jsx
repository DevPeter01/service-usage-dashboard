import { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  DollarSign,
  Gauge,
  Globe,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import KpiCard from '../components/KpiCard';
import ServiceStatusBadge from '../components/ServiceStatusBadge';
import RequestVolumeChart from '../components/RequestVolumeChart';
import ServiceTable from '../components/ServiceTable';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { exportRecordsCsv } from '../utils/exportCsv';
import {
  formatCompactNumber,
  formatInteger,
  formatLatencyMs,
  formatPercent,
  formatUsd,
  getServiceStatus,
  isValidNumber,
} from '../utils/formatters';

export default function ServiceDetailPage({
  serviceName,
  onBackToServices,
  dateRangeLabel,
  reloadToken,
}) {
  const [metrics, setMetrics] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetail() {
      setLoading(true);
      setError('');
      try {
        const q = `?service=${encodeURIComponent(serviceName)}`;
        const [mRes, rRes] = await Promise.all([
          fetch(`/api/metrics${q}`, { signal: controller.signal }),
          fetch(`/api/records${q}`, { signal: controller.signal }),
        ]);

        if (!mRes.ok) throw new Error(`Failed to load metrics (${mRes.status}).`);
        if (!rRes.ok) throw new Error(`Failed to load records (${rRes.status}).`);

        const [mJson, rJson] = await Promise.all([mRes.json(), rRes.json()]);
        setMetrics(mJson);
        setRecords(Array.isArray(rJson?.records) ? rJson.records : []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Unable to load service details.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDetail();
    return () => controller.abort();
  }, [serviceName, reloadToken]);

  const regionBreakdown = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      const reg = r?.region || 'unknown';
      if (!map.has(reg)) {
        map.set(reg, {
          region: reg,
          requests: 0,
          errors: 0,
          p95Sum: 0,
          p95Count: 0,
          costUsd: 0,
          recordCount: 0,
        });
      }
      const entry = map.get(reg);
      entry.requests += isValidNumber(r.requests) ? r.requests : 0;
      entry.errors += isValidNumber(r.errors) ? r.errors : 0;
      if (isValidNumber(r.p95_ms)) {
        entry.p95Sum += r.p95_ms;
        entry.p95Count += 1;
      }
      if (isValidNumber(r.cost_usd) && r.cost_usd >= 0) {
        entry.costUsd += r.cost_usd;
      }
      entry.recordCount += 1;
    }

    return Array.from(map.values())
      .map((entry) => ({
        region: entry.region,
        requests: entry.requests,
        errors: entry.errors,
        errorRatePct:
          entry.requests > 0 ? (entry.errors / entry.requests) * 100 : 0,
        avgP95Ms: entry.p95Count > 0 ? entry.p95Sum / entry.p95Count : null,
        costUsd: entry.costUsd,
        recordCount: entry.recordCount,
      }))
      .sort((a, b) => b.requests - a.requests);
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        String(r.date || '').toLowerCase().includes(q) ||
        String(r.region || '').toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  if (error) return <ErrorState message={error} onRetry={onBackToServices} />;
  if (loading && !metrics) return <LoadingState />;
  if (!loading && records.length === 0) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackToServices}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Services</span>
        </button>
        <EmptyState onReset={onBackToServices} />
      </div>
    );
  }

  const hasValidP95 = records.some((r) => isValidNumber(r?.p95_ms));
  const status = getServiceStatus(metrics?.errorRatePct, metrics?.avgP95Ms);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToServices}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          <span>Back to Services</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-600">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {regionBreakdown.map((r) => r.region).join(', ') || '—'}
            </span>
          </span>
          <ServiceStatusBadge status={status} />
        </div>
      </div>

      {/* Service Overview KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Requests"
          value={formatInteger(metrics?.totalRequests)}
          description={`${records.length} daily records for ${serviceName}`}
          icon={Activity}
          accent="blue"
        />
        <KpiCard
          title="Error Rate"
          value={formatPercent(metrics?.errorRatePct)}
          description="Aggregated error share"
          icon={AlertTriangle}
          accent={
            status === 'Critical' ? 'red' : status === 'Warning' ? 'amber' : 'green'
          }
          pill={<ServiceStatusBadge status={status} />}
        />
        <KpiCard
          title="Average P95 Latency"
          value={
            hasValidP95 && isValidNumber(metrics?.avgP95Ms)
              ? formatLatencyMs(metrics.avgP95Ms)
              : '—'
          }
          description="Mean P95 response time (nulls excluded)"
          icon={Gauge}
          accent="blue"
        />
        <KpiCard
          title="Total Valid Cost"
          value={formatUsd(metrics?.totalCostUsd)}
          description={
            metrics?.invalidCostCount > 0
              ? `Excludes ${metrics.invalidCostCount} negative cost entry`
              : `Total spend for ${serviceName}`
          }
          icon={DollarSign}
          accent="green"
        />
      </section>

      {/* Request Volume + Region Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <RequestVolumeChart
          records={records}
          totalRequests={metrics?.totalRequests}
          selectedService={serviceName}
          dateRangeLabel={dateRangeLabel}
          loading={loading}
        />

        <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Region-Wise Breakdown
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Actual dataset traffic and spend by deployment region
            </p>
          </div>

          <div className="w-full h-[150px] mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionBreakdown} layout="vertical" margin={{ top: 4, right: 20, left: 4, bottom: 4 }}>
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
                  dataKey="region"
                  width={110}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [formatInteger(v), 'Requests']}
                />
                <Bar
                  dataKey="requests"
                  fill="#3b82f6"
                  radius={[0, 6, 6, 0]}
                  barSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                <tr>
                  <th className="px-3.5 py-2.5">Region</th>
                  <th className="px-3.5 py-2.5 text-right">Requests</th>
                  <th className="px-3.5 py-2.5 text-right">Error Rate</th>
                  <th className="px-3.5 py-2.5 text-right">Avg P95</th>
                  <th className="px-3.5 py-2.5 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regionBreakdown.map((reg) => (
                  <tr key={reg.region}>
                    <td className="px-3.5 py-2.5 font-medium text-slate-900">
                      {reg.region}
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">
                      {formatInteger(reg.requests)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">
                      {formatPercent(reg.errorRatePct)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">
                      {formatLatencyMs(reg.avgP95Ms)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums font-medium">
                      {formatUsd(reg.costUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Daily Service Records */}
      <ServiceTable
        records={filteredRecords}
        selectedService={serviceName}
        onSelectService={() => {}}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onDownloadCsv={() =>
          exportRecordsCsv(filteredRecords, `${serviceName}-records.csv`)
        }
        loading={loading}
      />
    </div>
  );
}
