import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadData } from './lib/loadData.js';
import { computeMetrics, computePerServiceMetrics } from './lib/aggregators.js';
import { filterRecords } from './lib/records.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../client/dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');

const app = express();
const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST || '0.0.0.0';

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

// JSON 404 for unknown API paths
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve production React build
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
}

// SPA fallback for React client-side routes
app.get('*', (_req, res, next) => {
  if (!fs.existsSync(clientIndexPath)) {
    return res.status(404).json({ error: 'Frontend production build not found' });
  }
  res.sendFile(clientIndexPath, (err) => {
    if (err) next(err);
  });
});

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});
