export function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatCompactNumber(value) {
  if (!isValidNumber(value)) return '—';
  if (Math.abs(value) >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
  if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}

export function formatInteger(value) {
  if (!isValidNumber(value)) return '—';
  return Math.round(value).toLocaleString('en-US');
}

export function formatPercent(value, decimals = 2) {
  if (!isValidNumber(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

export function formatLatencyMs(value) {
  if (!isValidNumber(value)) return '—';
  return `${Math.round(value).toLocaleString('en-US')} ms`;
}

export function formatUsd(value) {
  if (!isValidNumber(value)) return '—';
  if (value < 0) return `-$${Math.abs(value).toFixed(2)}`;
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatShortDate(dateStr) {
  if (typeof dateStr !== 'string') return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return dateStr;
  return `${MONTH_SHORT[monthIdx]} ${day}`;
}

export function formatDisplayDateRange(minDate, maxDate) {
  if (!minDate || !maxDate) return 'October 2026';
  const [y1, m1, d1] = minDate.split('-').map(Number);
  const [y2, m2, d2] = maxDate.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return `${minDate} – ${maxDate}`;
  if (y1 === y2 && m1 === m2) {
    return `${MONTH_SHORT[m1 - 1]} ${d1} – ${d2}, ${y1}`;
  }
  return `${MONTH_SHORT[m1 - 1]} ${d1}, ${y1} – ${MONTH_SHORT[m2 - 1]} ${d2}, ${y2}`;
}

export function deriveDateBounds(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return { minDate: '', maxDate: '' };
  }
  const dates = records
    .map((r) => r?.date)
    .filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (dates.length === 0) return { minDate: '', maxDate: '' };
  return { minDate: dates[0], maxDate: dates[dates.length - 1] };
}

/**
 * Transparent status thresholds:
 * - Critical: errorRatePct >= 1.0% or p95Ms >= 800 ms
 * - Warning:  errorRatePct >= 0.5% or p95Ms >= 400 ms
 * - Healthy:  below warning thresholds
 */
export function getServiceStatus(errorRatePct, p95Ms = null) {
  const validErr = isValidNumber(errorRatePct);
  const validP95 = isValidNumber(p95Ms);

  if ((validErr && errorRatePct >= 1.0) || (validP95 && p95Ms >= 800)) {
    return 'Critical';
  }
  if ((validErr && errorRatePct >= 0.5) || (validP95 && p95Ms >= 400)) {
    return 'Warning';
  }
  return 'Healthy';
}

export function getErrorRateStatus(errorRatePct) {
  if (!isValidNumber(errorRatePct)) return 'Unknown';
  if (errorRatePct >= 1.0) return 'Critical';
  if (errorRatePct >= 0.5) return 'Warning';
  return 'Healthy';
}
