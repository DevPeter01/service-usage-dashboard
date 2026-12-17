import FilterToolbar from '../components/FilterToolbar';
import KpiGrid from '../components/KpiGrid';
import RequestVolumeChart from '../components/RequestVolumeChart';
import LatencyChart from '../components/LatencyChart';
import ErrorRateChart from '../components/ErrorRateChart';
import ServiceTable from '../components/ServiceTable';
import DataQualityPanel from '../components/DataQualityPanel';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { exportRecordsCsv } from '../utils/exportCsv';

export default function OverviewPage({
  services,
  selectedService,
  onServiceChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  datasetBounds,
  dateError,
  onResetFilters,
  onRefresh,
  refreshing,
  loading,
  error,
  metrics,
  records,
  filteredTableRecords,
  searchQuery,
  onSearchChange,
  dateRangeLabel,
}) {
  const isInitialLoading = loading && !metrics;
  const isEmpty = !loading && !error && !dateError && metrics && records.length === 0;

  return (
    <>
      <FilterToolbar
        services={services}
        selectedService={selectedService}
        onServiceChange={onServiceChange}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={onStartDateChange}
        onEndDateChange={onEndDateChange}
        minDate={datasetBounds.minDate}
        maxDate={datasetBounds.maxDate}
        dateError={dateError}
        onResetFilters={onResetFilters}
        onRefresh={onRefresh}
        onExportCsv={() => exportRecordsCsv(filteredTableRecords)}
        canExport={!loading && filteredTableRecords.length > 0}
        refreshing={refreshing}
        disabled={loading && services.length === 0}
      />

      {error ? (
        <ErrorState message={error} onRetry={onRefresh} />
      ) : isInitialLoading ? (
        <LoadingState />
      ) : isEmpty ? (
        <EmptyState onReset={onResetFilters} />
      ) : (
        <>
          <KpiGrid
            metrics={metrics}
            records={records}
            servicesCount={services.length}
            selectedService={selectedService}
          />

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <RequestVolumeChart
              records={records}
              totalRequests={metrics?.totalRequests}
              selectedService={selectedService}
              dateRangeLabel={dateRangeLabel}
              loading={loading}
            />
            <LatencyChart
              perService={metrics?.perService || []}
              dateRangeLabel={dateRangeLabel}
              loading={loading}
            />
          </div>

          <ServiceTable
            records={filteredTableRecords}
            selectedService={selectedService}
            onSelectService={onServiceChange}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onDownloadCsv={() => exportRecordsCsv(filteredTableRecords)}
            loading={loading}
          />

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            <ErrorRateChart
              perService={metrics?.perService || []}
              loading={loading}
            />
            <DataQualityPanel notes={metrics?.dataQuality?.notes} />
          </div>
        </>
      )}
    </>
  );
}
