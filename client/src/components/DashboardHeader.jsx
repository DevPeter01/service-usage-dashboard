import {
  Calendar,
  ChevronRight,
  Database,
  Menu,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';

export default function DashboardHeader({
  title,
  description,
  breadcrumbs,
  onNavigate,
  dateRangeLabel,
  searchQuery,
  onSearchChange,
  showSearch = true,
  onRefresh,
  refreshing,
  datasetStatus,
  onOpenMobileMenu,
}) {
  const isError = datasetStatus === 'error';
  const isLoading = datasetStatus === 'loading';

  return (
    <header className="bg-white border-b border-slate-200/80">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 -ml-1.5 mt-0.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1 text-[11px] font-medium text-slate-400"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-300" />}
                    {isLast ? (
                      <span className="text-blue-600">{crumb.label}</span>
                    ) : (
                      <a
                        href={crumb.path}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(crumb.path);
                        }}
                        className="hover:text-slate-600 transition-colors"
                      >
                        {crumb.label}
                      </a>
                    )}
                  </span>
                );
              })}
            </nav>
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight leading-tight mt-0.5">
              {title}
            </h1>
            {description && (
              <p className="text-xs text-slate-500 mt-0.5">{description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              isError
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
            ) : (
              <Database
                className={`w-3.5 h-3.5 ${
                  isLoading ? 'text-amber-500' : 'text-emerald-600'
                }`}
              />
            )}
            <span className="hidden xl:inline">
              {isError
                ? 'Backend unavailable'
                : isLoading
                ? 'Loading…'
                : 'System data loaded'}
            </span>
          </div>

          {showSearch && (
            <div className="relative flex-1 sm:flex-initial sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search services, dates…"
                aria-label="Search service records"
                className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>
          )}

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{dateRangeLabel}</span>
          </div>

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
        </div>
      </div>
    </header>
  );
}
