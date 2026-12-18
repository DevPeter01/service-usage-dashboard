import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isValidRecord } from './validators.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_PATH = path.resolve(__dirname, '../data/service-usage.json');

/**
 * Load the dataset, normalize service names in memory,
 * remove exact duplicate records only, and collect data-quality observations.
 *
 * @returns {{ records: Array, dataQuality: { notes: string[], summary: Object, issues: Array } }}
 */
export function loadData() {
  const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

  const seen = new Set();
  const records = [];
  const notes = [];
  const issues = [];

  let duplicatesRemoved = 0;
  let caseNormalized = 0;
  let negativeCosts = 0;
  let nullP95 = 0;

  for (const rawRecord of raw) {
    const record = { ...rawRecord };
    const originalService = record.service;
    record.service = String(record.service).toLowerCase();
    if (originalService !== record.service) {
      caseNormalized++;
      issues.push({
        id: `casing-${record.date}-${records.length}`,
        issue: 'Service name casing inconsistency',
        service: record.service,
        date: record.date,
        observedValue: `"${originalService}"`,
        treatment: `Normalized in memory to "${record.service}"`,
        status: 'Normalized',
        severity: 'info',
      });
    }

    if (!isValidRecord(record)) {
      notes.push('Skipped invalid record (missing or wrong-typed fields).');
      continue;
    }

    const key = JSON.stringify(record);
    if (seen.has(key)) {
      duplicatesRemoved++;
      issues.push({
        id: `duplicate-${record.service}-${record.date}`,
        issue: 'Exact duplicate record',
        service: record.service,
        date: record.date,
        observedValue: `${record.requests.toLocaleString('en-US')} req · $${record.cost_usd.toFixed(2)}`,
        treatment: 'Removed exact duplicate during load',
        status: 'Removed',
        severity: 'info',
      });
      continue;
    }

    if (typeof record.cost_usd === 'number' && record.cost_usd < 0) {
      negativeCosts++;
      issues.push({
        id: `neg-cost-${record.service}-${record.date}`,
        issue: 'Negative cost value',
        service: record.service,
        date: record.date,
        observedValue: `$${record.cost_usd.toFixed(2)}`,
        treatment: 'Record preserved; cost excluded from valid cost totals',
        status: 'Excluded from totals',
        severity: 'warning',
      });
    }

    if (record.p95_ms === null || record.p95_ms === undefined) {
      nullP95++;
      issues.push({
        id: `null-p95-${record.service}-${record.date}`,
        issue: 'Missing P95 latency',
        service: record.service,
        date: record.date,
        observedValue: 'null',
        treatment: 'Record preserved; excluded from average P95 latency',
        status: 'Excluded from average',
        severity: 'warning',
      });
    }

    seen.add(key);
    records.push(record);
  }

  if (duplicatesRemoved > 0) {
    notes.push(`Removed ${duplicatesRemoved} exact duplicate record(s).`);
  }
  if (caseNormalized > 0) {
    notes.push(`Normalized service name casing for ${caseNormalized} record(s).`);
  }
  if (negativeCosts > 0) {
    notes.push(`Found ${negativeCosts} record(s) with negative cost_usd; excluded from cost totals.`);
  }
  if (nullP95 > 0) {
    notes.push(`Found ${nullP95} record(s) with null p95_ms; excluded from average latency.`);
  }

  const ledgerOct25 = records.find(
    (r) => r.service === 'ledger' && r.date === '2026-10-25'
  );
  const ledgerOct26 = records.find(
    (r) => r.service === 'ledger' && r.date === '2026-10-26'
  );
  if (ledgerOct25) {
    issues.push({
      id: 'ledger-date-2026-10-25',
      issue: 'Ledger date inconsistency',
      service: 'ledger',
      date: ledgerOct26 ? '2026-10-25 / 2026-10-26' : '2026-10-25',
      observedValue: ledgerOct26
        ? `Oct 25: ${ledgerOct25.requests.toLocaleString('en-US')} req · Oct 26: ${ledgerOct26.requests.toLocaleString('en-US')} req`
        : `${ledgerOct25.requests.toLocaleString('en-US')} req`,
      treatment: 'Preserved questionable ledger date without altering source data',
      status: 'Preserved',
      severity: 'warning',
    });
  }

  notes.push('Preserved questionable ledger date on 2026-10-25 (not corrected).');

  return {
    records,
    dataQuality: {
      notes,
      summary: {
        originalRecordCount: raw.length,
        deduplicatedRecordCount: records.length,
        duplicatesRemoved,
        caseNormalizedCount: caseNormalized,
        negativeCostCount: negativeCosts,
        nullP95Count: nullP95,
      },
      issues,
    },
  };
}
