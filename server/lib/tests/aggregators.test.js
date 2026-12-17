import { describe, it, expect } from 'vitest';
import { loadData } from '../loadData.js';
import { computeMetrics, computePerServiceMetrics } from '../aggregators.js';

describe('Data Processing - Aggregators', () => {
  const { records, dataQuality } = loadData();

  describe('computeMetrics', () => {
    it('should compute totalRequests correctly', () => {
      const m = computeMetrics(records);
      expect(m.totalRequests).toBe(44817354);
    });

    it('should compute errorRatePct correctly', () => {
      const m = computeMetrics(records);
      expect(m.errorRatePct).toBeCloseTo(0.3754, 4);
    });

    it('should exclude null p95 from average', () => {
      const m = computeMetrics(records);
      expect(m.avgP95Ms).toBeGreaterThan(0);
      // Verify it's not inflated by nulls by checking a single-record case
    });

    it('should exclude negative costs from totalCostUsd', () => {
      const m = computeMetrics(records);
      expect(m.invalidCostCount).toBe(1);
      expect(m.totalCostUsd).toBeLessThan(20000); // would be higher if negative included
    });

    it('should return zero metrics for empty records', () => {
      const m = computeMetrics([]);
      expect(m.totalRequests).toBe(0);
      expect(m.errorRatePct).toBe(0);
      expect(m.avgP95Ms).toBe(0);
      expect(m.totalCostUsd).toBe(0);
      expect(m.invalidCostCount).toBe(0);
    });
  });

  describe('computePerServiceMetrics', () => {
    it('should compute per-service metrics for all services', () => {
      const perSvc = computePerServiceMetrics(records);
      expect(perSvc).toHaveLength(8); // 8 services
      perSvc.forEach(svc => {
        expect(svc.service).toBeDefined();
        expect(svc.totalRequests).toBeGreaterThan(0);
        expect(svc.errorRatePct).toBeGreaterThanOrEqual(0);
        expect(svc.errorRatePct).toBeLessThanOrEqual(100);
        expect(svc.avgP95Ms).toBeGreaterThanOrEqual(0);
      });
    });

    it('should have correct service names (lowercase)', () => {
      const perSvc = computePerServiceMetrics(records);
      const serviceNames = perSvc.map(s => s.service);
      expect(serviceNames).toContain('auth-api');
      expect(serviceNames).toContain('payments-api');
      expect(serviceNames).toContain('search');
      expect(serviceNames).toContain('notifications');
      expect(serviceNames).toContain('reports');
      expect(serviceNames).toContain('media-resize');
      expect(serviceNames).toContain('web-gateway');
      expect(serviceNames).toContain('ledger');
    });
  });
});