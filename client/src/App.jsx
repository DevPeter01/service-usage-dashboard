import { useState, useEffect, useCallback, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import DashboardHeader from './components/DashboardHeader';
import OverviewPage from './pages/OverviewPage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import PerformancePage from './pages/PerformancePage';
import UsageAnalyticsPage from './pages/UsageAnalyticsPage';
import DataQualityPage from './pages/DataQualityPage';
import { useAppRouter } from './utils/router';
import { deriveDateBounds, formatDisplayDateRange } from './utils/formatters';

export default function App() {
  const { route, navigate } = useAppRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [services, setServices] = useState([]);
  const [allRegions, setAllRegions] = useState([]);
  const [selectedService, setSelectedService] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [datasetBounds, setDatasetBounds] = useState({ minDate: '', maxDate: '' });

  const [metrics, setMetrics] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const dateError = useMemo(() => {
    if (startDate && endDate && startDate > endDate) {
      return 'Start date cannot be after end date. Adjust the range to load data.';
    }
    return '';
  }, [startDate, endDate]);

  const loadMetadata = useCallback(async (signal) => {
    const [healthRes, servicesRes] = await Promise.all([
      fetch('/api/health', { signal }),
      fetch('/api/services', { signal }),
    ]);

    if (!healthRes.ok) {
      throw new Error(
        'Backend health check failed. Ensure the API server is running on port 3001.'
      );
    }
    if (!servicesRes.ok) {
      throw new Error(`Failed to fetch services (${servicesRes.status}).`);
    }

    const servicesJson = await servicesRes.json();
    if (Array.isArray(servicesJson?.services)) {
      setServices(servicesJson.services);
    }
  }, []);

  useEffect(() => {
    if (dateError) return;

    const controller = new AbortController();

    async function loadDashboard() {
      if (reloadToken > 0) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        await loadMetadata(controller.signal);

        const params = new URLSearchParams();
        if (selectedService) params.append('service', selectedService);
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        const query = params.toString();
        const suffix = query ? `?${query}` : '';

        const [metricsRes, recordsRes] = await Promise.all([
          fetch(`/api/metrics${suffix}`, { signal: controller.signal }),
          fetch(`/api/records${suffix}`, { signal: controller.signal }),
        ]);

        if (!metricsRes.ok) {
          throw new Error(`Failed to fetch metrics (${metricsRes.status}).`);
        }
        if (!recordsRes.ok) {
          throw new Error(`Failed to fetch records (${recordsRes.status}).`);
        }

        const [metricsJson, recordsJson] = await Promise.all([
          metricsRes.json(),
          recordsRes.json(),
        ]);

        const nextRecords = Array.isArray(recordsJson?.records)
          ? recordsJson.records
          : [];
        setMetrics(metricsJson);
        setRecords(nextRecords);

        if (!selectedService && !startDate && !endDate && nextRecords.length > 0) {
          setDatasetBounds(deriveDateBounds(nextRecords));
          const regions = [
            ...new Set(nextRecords.map((r) => r?.region).filter(Boolean)),
          ].sort();
          setAllRegions(regions);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(
          err.message ||
            'Unable to reach the backend API. Ensure the Express server is running.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    loadDashboard();
    return () => controller.abort();
  }, [selectedService, startDate, endDate, dateError, reloadToken, loadMetadata]);

  const filteredTableRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        String(r?.service || '').toLowerCase().includes(q) ||
        String(r?.date || '').toLowerCase().includes(q) ||
        String(r?.region || '').toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  const handleRefresh = () => {
    setReloadToken((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setSelectedService('');
    setSelectedRegion('');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
  };

  const handleOpenServiceDetail = useCallback(
    (serviceName) => {
      if (!serviceName) return;
      navigate(`/services/${encodeURIComponent(serviceName)}`);
    },
    [navigate]
  );

  const dateRangeLabel = useMemo(() => {
    if (startDate || endDate) {
      return formatDisplayDateRange(
        startDate || datasetBounds.minDate,
        endDate || datasetBounds.maxDate
      );
    }
    return formatDisplayDateRange(datasetBounds.minDate, datasetBounds.maxDate);
  }, [startDate, endDate, datasetBounds]);

  const datasetStatus = error ? 'error' : loading ? 'loading' : 'ready';

  const renderPage = () => {
    switch (route.page) {
      case 'services':
        return (
          <ServicesPage
            metrics={metrics}
            loading={loading}
            error={error}
            onRetry={handleRefresh}
            onOpenService={handleOpenServiceDetail}
            globalSearch={searchQuery}
          />
        );
      case 'service-detail':
        return (
          <ServiceDetailPage
            serviceName={route.serviceName}
            onBackToServices={() => navigate('/services')}
            dateRangeLabel={dateRangeLabel}
            reloadToken={reloadToken}
          />
        );
      case 'performance':
        return (
          <PerformancePage
            services={services}
            selectedService={selectedService}
            onServiceChange={setSelectedService}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            datasetBounds={datasetBounds}
            dateError={dateError}
            onResetFilters={handleResetFilters}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            loading={loading}
            error={error}
            metrics={metrics}
            records={records}
            dateRangeLabel={dateRangeLabel}
            onOpenService={handleOpenServiceDetail}
          />
        );
      case 'analytics':
        return (
          <UsageAnalyticsPage
            services={services}
            allRegions={allRegions}
            selectedService={selectedService}
            onServiceChange={setSelectedService}
            selectedRegion={selectedRegion}
            onRegionChange={setSelectedRegion}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            datasetBounds={datasetBounds}
            dateError={dateError}
            onResetFilters={handleResetFilters}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            loading={loading}
            error={error}
            metrics={metrics}
            records={records}
            dateRangeLabel={dateRangeLabel}
          />
        );
      case 'data-quality':
        return (
          <DataQualityPage
            metrics={metrics}
            loading={loading}
            error={error}
            onRetry={handleRefresh}
          />
        );
      case 'overview':
      default:
        return (
          <OverviewPage
            services={services}
            selectedService={selectedService}
            onServiceChange={setSelectedService}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            datasetBounds={datasetBounds}
            dateError={dateError}
            onResetFilters={handleResetFilters}
            onRefresh={handleRefresh}
            refreshing={refreshing}
            loading={loading}
            error={error}
            metrics={metrics}
            records={records}
            filteredTableRecords={filteredTableRecords}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            dateRangeLabel={dateRangeLabel}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex">
      <Sidebar
        activeNavId={route.navId}
        onNavigate={navigate}
        datasetStatus={datasetStatus}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          title={route.title}
          description={route.description}
          breadcrumbs={route.breadcrumbs}
          onNavigate={navigate}
          dateRangeLabel={dateRangeLabel}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          showSearch={route.page === 'overview' || route.page === 'services'}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          datasetStatus={datasetStatus}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-5 space-y-5">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
