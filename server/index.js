import express from 'express';
import cors from 'cors';
import { loadData } from './lib/loadData.js';
import { computeMetrics } from './lib/aggregators.js';
import { computePerServiceMetrics } from './lib/aggregators.js';
import { filterRecords } from './lib/records.js';

const app = express();
const port = process.env.PORT || 3001;

// Load and normalize data once on startup
const { records, dataQuality } = loadData();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Canonical service names
app.get('/api/services', (_req, res) => {
  const services = [...new Set(records.map(r => r.service))].sort();
  res.json({ services });
});

// Aggregated metrics
app.get('/api/metrics', (req, res) => {
  const { service, startDate, endDate } = req.query;
  const filtered = filterRecords(records, { service, startDate, endDate });
  const metrics = computeMetrics(filtered);
  const perService = computePerServiceMetrics(filtered);
  res.json({ ...metrics, dataQuality, perService });
});

// Raw records with optional filters
app.get('/api/records', (req, res) => {
  const { service, startDate, endDate } = req.query;
  const filtered = filterRecords(records, { service, startDate, endDate });
  res.json({ records: filtered });
});

// 404 for unknown API paths
app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
