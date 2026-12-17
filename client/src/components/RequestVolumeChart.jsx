import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  formatCompactNumber,
  formatInteger,
  formatShortDate,
} from '../utils/formatters';

function VolumeTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const value = payload[0]?.value;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs">
      <p className="font-semibold text-slate-900 mb-1">
        {formatShortDate(label)} ({label})
      </p>
      <div className="flex items-center justify-between gap-4 text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-600" />
          Requests
        </span>
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatInteger(value)}
        </span>
      </div>
    </div>
  );
}

export default function RequestVolumeChart({
  records,
  totalRequests,
  selectedService,
  dateRangeLabel,
  loading,
}) {
  const chartData = useMemo(() => {
    if (!Array.isArray(records) || records.length === 0) return [];
    const byDate = records.reduce((acc, rec) => {
      if (typeof rec?.date !== 'string') return acc;
      acc[rec.date] =
        (acc[rec.date] || 0) + (typeof rec.requests === 'number' ? rec.requests : 0);
      return acc;
    }, {});

    return Object.entries(byDate)
      .map(([date, requests]) => ({ date, requests }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [records]);

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Request Volume Over Time
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Total in selection:{' '}
            <span className="font-medium text-slate-600 tabular-nums">
              {formatInteger(totalRequests)}
            </span>
            {selectedService ? ` · ${selectedService}` : ''}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{dateRangeLabel}</span>
        </span>
      </div>

      {loading ? (
        <div className="h-[260px] rounded-lg bg-slate-50 animate-pulse flex items-center justify-center text-xs text-slate-400">
          Loading request volume…
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[260px] rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-500">
          No daily request records match the current filters.
        </div>
      ) : (
        <div className="w-full h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -6, bottom: 0 }}
            >
              <defs>
                <linearGradient id="trafficVolumeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.24} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                minTickGap={22}
              />
              <YAxis
                tickFormatter={formatCompactNumber}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip content={<VolumeTooltip />} />
              <Area
                type="monotone"
                dataKey="requests"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#trafficVolumeFill)"
                fillOpacity={1}
                isAnimationActive={false}
                activeDot={{
                  r: 5,
                  fill: '#ffffff',
                  stroke: '#3b82f6',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
