import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Info, Search } from 'lucide-react';
import ServiceStatusBadge from './ServiceStatusBadge';
import {
  formatInteger,
  formatLatencyMs,
  formatPercent,
  formatUsd,
  getServiceStatus,
  isValidNumber,
} from '../utils/formatters';

const PAGE_SIZE = 10;

export default function ServiceTable({
  records,
  selectedService,
  onSelectService,
  searchQuery,
  onSearchChange,
  onDownloadCsv,
  loading,
}) {
  const rows = Array.isArray(records) ? records : [];
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [rows.length, selectedService, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = showAll
    ? rows
    : rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      {/* Header matching reference "Service Status" bar */}
      <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Service Details
          </h2>
          <span
            title="Thresholds: Healthy (<0.5% error & <400ms), Warning (≥0.5% or ≥400ms), Critical (≥1.0% or ≥800ms)"
            className="text-slate-400 hover:text-slate-600 cursor-help"
          >
            <Info className="w-3.5 h-3.5" />
          </span>
          {!loading && (
            <span className="text-xs text-slate-400 tabular-nums">
              ({rows.length.toLocaleString('en-US')})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search"
              aria-label="Search table rows"
              className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download Data</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="px-5 py-8 text-xs text-slate-400 border-t border-slate-100">
          Loading service details…
        </div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-slate-500 border-t border-slate-100">
          No service records match the current filters.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border-t border-slate-200/80">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 font-medium">
                <tr>
                  <th scope="col" className="px-5 py-3">Status</th>
                  <th scope="col" className="px-5 py-3">Service</th>
                  <th scope="col" className="px-5 py-3 text-right">Requests</th>
                  <th scope="col" className="px-5 py-3 text-right">Errors</th>
                  <th scope="col" className="px-5 py-3 text-right">Error Rate</th>
                  <th scope="col" className="px-5 py-3 text-right">P95 Latency</th>
                  <th scope="col" className="px-5 py-3 text-right">Cost (USD)</th>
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

                  const status = getServiceStatus(errorRate, row?.p95_ms);
                  const isSelected = Boolean(
                    selectedService && row?.service === selectedService
                  );

                  const rateColor =
                    errorRate === null
                      ? 'text-slate-400'
                      : errorRate >= 1.0
                      ? 'text-red-600 font-medium'
                      : errorRate >= 0.5
                      ? 'text-amber-600 font-medium'
                      : 'text-emerald-600 font-medium';

                  const latencyColor = !isValidNumber(row?.p95_ms)
                    ? 'text-slate-400'
                    : row.p95_ms >= 800
                    ? 'text-red-600 font-medium'
                    : row.p95_ms >= 400
                    ? 'text-amber-600 font-medium'
                    : 'text-emerald-600 font-medium';

                  const isNegativeCost =
                    isValidNumber(row?.cost_usd) && row.cost_usd < 0;

                  return (
                    <tr
                      key={`${row?.service ?? 'svc'}-${row?.date ?? 'date'}-${idx}`}
                      onClick={() => {
                        if (row?.service) onSelectService(row.service);
                      }}
                      title={
                        row?.service
                          ? `Click to filter by ${row.service}`
                          : undefined
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60 hover:bg-blue-50'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      <td className="px-5 py-3 whitespace-nowrap">
                        <ServiceStatusBadge status={status} variant="dot" />
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">
                            {row?.service || '—'}
                          </span>
                          {row?.date && (
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {row.date}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums text-slate-700">
                        {formatInteger(row?.requests)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums text-slate-600">
                        {formatInteger(row?.errors)}
                      </td>
                      <td className={`px-5 py-3 text-right whitespace-nowrap tabular-nums ${rateColor}`}>
                        {formatPercent(errorRate)}
                      </td>
                      <td className={`px-5 py-3 text-right whitespace-nowrap tabular-nums ${latencyColor}`}>
                        {formatLatencyMs(row?.p95_ms)}
                      </td>
                      <td
                        className={`px-5 py-3 text-right whitespace-nowrap tabular-nums ${
                          isNegativeCost
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-700'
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

          {rows.length > PAGE_SIZE && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
              <span className="tabular-nums">
                {showAll
                  ? `Showing all ${rows.length} records`
                  : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                      safePage * PAGE_SIZE,
                      rows.length
                    )} of ${rows.length} records`}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium transition-colors"
                >
                  {showAll ? 'Paginate (10)' : 'Show all'}
                </button>

                {!showAll && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                      className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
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
                      aria-label="Next page"
                      className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
