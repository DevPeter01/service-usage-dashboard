import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatCompactNumber, formatLatencyMs } from '../utils/formatters';

function LatencyTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-slate-900">{label}</p>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span>Avg P95 Latency</span>
        <span className="font-semibold text-blue-600 tabular-nums">
          {formatLatencyMs(row?.avgP95Ms)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-400">
        <span>Total Requests</span>
        <span className="tabular-nums">{formatCompactNumber(row?.totalRequests)}</span>
      </div>
    </div>
  );
}

export default function LatencyChart({ perService, dateRangeLabel, loading }) {
  const data = useMemo(() => {
    if (!Array.isArray(perService)) return [];
    return [...perService].sort((a, b) => b.avgP95Ms - a.avgP95Ms);
  }, [perService]);

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            P95 Latency by Service
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Mean 95th-percentile latency (ms)
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{dateRangeLabel}</span>
        </span>
      </div>

      {loading ? (
        <div className="h-[260px] rounded-lg bg-slate-50 animate-pulse flex items-center justify-center text-xs text-slate-400">
          Loading latency chart…
        </div>
      ) : data.length === 0 ? (
        <div className="h-[260px] rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-500">
          No latency data available.
        </div>
      ) : (
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 14, right: 12, left: 0, bottom: 26 }}
            >
              <defs>
                <linearGradient id="latencyBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#93c5fd" stopOpacity={0.25} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="service"
                angle={-25}
                textAnchor="end"
                interval={0}
                height={52}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 'auto']}
                tickFormatter={(v) => `${Math.round(v)}ms`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
              <Tooltip content={<LatencyTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Bar
                dataKey="avgP95Ms"
                name="Avg P95 Latency (ms)"
                fill="url(#latencyBarGrad)"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
