import {
  Layers,
  ShieldCheck,
  FileText,
  Bell,
  Server,
  Gauge,
  BarChart3,
  Activity,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', path: '/', icon: Layers },
  { id: 'services', label: 'Services', path: '/services', icon: Server },
  { id: 'performance', label: 'Performance', path: '/performance', icon: Gauge },
  { id: 'analytics', label: 'Usage Analytics', path: '/analytics', icon: BarChart3 },
  { id: 'data-quality', label: 'Data Quality', path: '/data-quality', icon: ShieldCheck },
];

export default function Sidebar({
  activeNavId,
  onNavigate,
  datasetStatus,
  mobileOpen,
  onCloseMobile,
}) {
  const statusMeta = {
    ready: {
      dot: 'bg-emerald-500',
      label: 'System data loaded',
      sub: 'Dashboard v1.0',
    },
    loading: {
      dot: 'bg-amber-400',
      label: 'Loading dataset…',
      sub: 'Dashboard v1.0',
    },
    error: {
      dot: 'bg-red-500',
      label: 'Backend unavailable',
      sub: 'Dashboard v1.0',
    },
  }[datasetStatus] || {
    dot: 'bg-slate-400',
    label: 'Dataset status',
    sub: 'Dashboard v1.0',
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between bg-white select-none">
      <div>
        <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold text-blue-600 tracking-tight leading-none">
                ServiceOps
              </div>
              <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                Infrastructure Analytics
              </div>
            </div>
          </a>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavId === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.path);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="mx-4 my-2 border-t border-slate-100" />

        <div className="px-5 py-2 space-y-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-slate-300" />
            <span>30-day rolling dataset</span>
          </div>
          <div className="flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-slate-300" />
            <span>Static telemetry snapshot</span>
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusMeta.dot}`} />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-800 truncate">
              {statusMeta.label}
            </div>
            <div className="text-[11px] text-slate-400">{statusMeta.sub}</div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 bg-white sticky top-0 h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full border-r border-slate-200 bg-white shadow-xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
