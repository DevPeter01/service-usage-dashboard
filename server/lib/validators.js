export function isNullP95(record) {
  return record.p95_ms === null || record.p95_ms === undefined;
}

export function isNegativeCost(record) {
  return typeof record.cost_usd === 'number' && record.cost_usd < 0;
}

export function isValidRecord(record) {
  return (
    typeof record.date === 'string' &&
    typeof record.service === 'string' &&
    typeof record.requests === 'number' &&
    typeof record.errors === 'number' &&
    (typeof record.p95_ms === 'number' || record.p95_ms === null) &&
    typeof record.cost_usd === 'number'
  );
}