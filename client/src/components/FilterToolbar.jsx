import {
  ChevronDown,
  Filter,
  RotateCcw,
  CalendarRange,
  RefreshCw,
  Download,
} from 'lucide-react';

export default function FilterToolbar({
  services,
  selectedService,
  onServiceChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  minDate,
  maxDate,
  dateError,
  onResetFilters,
  onRefresh,
  onExportCsv,
  canExport,
  refreshing,
  disabled,
}) {
  const hasActiveFilters = Boolean(selectedService || startDate || endDate);

  return (
    <section aria-label="Dashboard controls" className="space-y-2">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Service selector pill */}
          <div className="relative inline-flex items-center">
            <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
            <select
              id="service-filter"
              aria-label="Filter by service"
              value={selectedService}
              disabled={disabled}
              onChange={(e) => onServiceChange(e.target.value)}
              className="appearance-none bg-white border border-slate-200 rounded-lg pl-8 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <option value="">All Services</option>
              {services.map((serviceName) => (
                <option key={serviceName} value={serviceName}>
                  {serviceName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5" />
          </div>

          {/* Start date */}
          <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-600 shadow-xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
            <CalendarRange className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-400 font-medium">From</span>
            <input
              id="start-date-filter"
              type="date"
              aria-label="Start Date"
              value={startDate}
              min={minDate || undefined}
              max={endDate || maxDate || undefined}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            />
          </label>

          {/* End date */}
          <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-600 shadow-xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
            <CalendarRange className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-400 font-medium">To</span>
            <input
              id="end-date-filter"
              type="date"
              aria-label="End Date"
              value={endDate}
              min={startDate || minDate || undefined}
              max={maxDate || undefined}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            />
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={!canExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium shadow-sm hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {dateError && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {dateError}
        </p>
      )}
    </section>
  );
}
