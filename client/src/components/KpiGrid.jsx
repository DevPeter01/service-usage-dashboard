import { Activity, AlertTriangle, DollarSign, Gauge } from 'lucide-react';
import KpiCard from './KpiCard';
import ServiceStatusBadge from './ServiceStatusBadge';
import {
  formatInteger,
  formatLatencyMs,
  formatPercent,
  formatUsd,
  getErrorRateStatus,
  isValidNumber,
} from '../utils/formatters';

export default function KpiGrid({ metrics, records, servicesCount, selectedService }) {
  const totalRequests = metrics?.totalRequests;
  const errorRate = metrics?.errorRatePct;
  const avgP95 = metrics?.avgP95Ms;
  const totalCost = metrics?.totalCostUsd;
  const invalidCostCount = metrics?.invalidCostCount ?? 0;

  const hasValidP95 =
    Array.isArray(records) && records.some((r) => isValidNumber(r?.p95_ms));

  const errorStatus = getErrorRateStatus(errorRate);
  const errorAccent =
    errorStatus === 'Critical'
      ? 'red'
      : errorStatus === 'Warning'
      ? 'amber'
      : errorStatus === 'Healthy'
      ? 'green'
      : 'slate';

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      <KpiCard
        title="Total Requests"
        value={formatInteger(totalRequests)}
        description="Requests processed in selected period"
        icon={Activity}
        accent="blue"
        pill={
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
            {selectedService || `${servicesCount || 8} services`}
          </span>
        }
      />

      <KpiCard
        title="Error Rate"
        value={formatPercent(errorRate)}
        description="Aggregated failure share"
        icon={AlertTriangle}
        accent={errorAccent}
        pill={
          isValidNumber(errorRate) ? (
            <ServiceStatusBadge status={errorStatus} />
          ) : null
        }
      />

      <KpiCard
        title="Average P95 Latency"
        value={
          hasValidP95 && isValidNumber(avgP95) ? formatLatencyMs(avgP95) : '—'
        }
        description="Mean 95th-percentile (nulls excluded)"
        icon={Gauge}
        accent="blue"
        pill={
          hasValidP95 ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
              P95
            </span>
          ) : null
        }
      />

      <KpiCard
        title="Total Cost"
        value={formatUsd(totalCost)}
        description={
          invalidCostCount > 0
            ? `Excludes ${invalidCostCount} invalid negative cost`
            : 'Valid spend in selected period'
        }
        icon={DollarSign}
        accent="green"
        pill={
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
            USD
          </span>
        }
      />
    </section>
  );
}
