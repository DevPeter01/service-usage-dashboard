export function exportRecordsCsv(rows, filename = 'service-usage-export.csv') {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const headers = ['date', 'service', 'region', 'requests', 'errors', 'p95_ms', 'cost_usd'];
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r?.[h];
          return val === null || val === undefined ? '' : JSON.stringify(val);
        })
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
