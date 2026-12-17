/**
 * Pure aggregation functions for the metrics endpoint.
 * These are intentionally side-effect free so they can be unit tested easily.
 */

/**
 * Aggregate the provided records into KPI-like numbers.
 *
 * @param {Array} records - already normalized (lowercase service)
 * @returns {Object} metrics payload (without dataQuality/period)
 */
export function computeMetrics(records) {
  let totalRequests = 0;
  let totalErrors = 0;
  let totalCost = 0;
  let invalidCostCount = 0;

  for (const rec of records) {
    totalRequests += rec.requests;
    totalErrors += rec.errors;
    if (typeof rec.cost_usd === 'number' && !isNaN(rec.cost_usd)) {
      if (rec.cost_usd >= 0) {
        totalCost += rec.cost_usd;
      } else {
        invalidCostCount++;
      }
    }
  }

  let sumP95 = 0;
  let p95Count = 0;
  for (const rec of records) {
    const val = rec.p95_ms;
    if (typeof val === 'number' && !isNaN(val)) {
      sumP95 += val;
      p95Count++;
    }
  }
  const avgP95 = p95Count === 0 ? 0 : sumP95 / p95Count;

  const errorRatePct = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;

  return {
    totalRequests,
    totalErrors,
    errorRatePct,
    avgP95Ms: avgP95,
    totalCostUsd: totalCost,
    invalidCostCount,
  };
}

/**
 * Compute per-service metrics from an array of normalized records.
 *
 * @param {Array} records
 * @returns {Array<{service:string, totalRequests:number, errorRatePct:number, avgP95Ms:number}>}
 */
export function computePerServiceMetrics(records) {
  const services = [...new Set(records.map(r => r.service))];
  const result = [];
  for (const svc of services) {
    const svcRecords = records.filter(r => r.service === svc);
    const m = computeMetrics(svcRecords);
    result.push({
      service: svc,
      totalRequests: m.totalRequests,
      totalErrors: m.totalErrors,
      errorRatePct: m.errorRatePct,
      avgP95Ms: m.avgP95Ms,
      totalCostUsd: m.totalCostUsd,
    });
  }
  return result;
}