import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatCompactNumber, formatPercent } from '../utils/formatters';

function ErrorTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-slate-900">{label}</p>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span>Error Rate</span>
        <span className="font-semibold text-red-600 tabular-nums">
          {formatPercent(row?.errorRatePct)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-400">
        <span>Total Requests</span>
        <span className="tabular-nums">{formatCompactNumber(row?.totalRequests)}</span>
      </div>
    </div>
  );
}

export default function ErrorRateChart({ perService, loading }) {
  const data = useMemo(() => {
    if (!Array.isArray(perService)) return [];
    return [...perService].sort((a, b) => b.errorRatePct - a.errorRatePct);
  }, [perService]);

  const chartHeight = Math.max(210, data.length * 32 + 28);

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Error Rate by Service
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Share of failed requests (%)
          </p>
        </div>
        <span className="text-[11px] font-medium text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-md">
          %
        </span>
      </div>

      {loading ? (
        <div className="h-[240px] rounded-lg bg-slate-50 animate-pulse flex items-center justify-center text-xs text-slate-400">
          Loading error rate chart…
        </div>
      ) : data.length === 0 ? (
        <div className="h-[240px] rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-500">
          No error rate data available.
        </div>
      ) : (
        <div className="w-full" style={{ height: `${chartHeight}px` }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
            >
              <defs>
                <linearGradient id="errorBarGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#fca5a5" stopOpacity={0.75} />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity={0.95} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis
                type="number"
                domain={[0, 'auto']}
                tickFormatter={(v) => `${Number(v).toFixed(1)}%`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="service"
                width={104}
                tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ErrorTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Bar
                dataKey="errorRatePct"
                name="Error Rate (%)"
                fill="url(#errorBarGrad)"
                radius={[0, 6, 6, 0]}
                barSize={16}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
