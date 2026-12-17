export function filterRecords(records, { service, startDate, endDate } = {}) {
  if (!Array.isArray(records)) return [];
  return records.filter((r) => {
    const matchesService = !service || r.service === service;
    const sd = startDate ? new Date(startDate) : null;
    const ed = endDate ? new Date(endDate) : null;
    const rDate = new Date(r.date);
    const matchesDate = (!sd || rDate >= sd) && (!ed || rDate <= ed);
    return matchesService && matchesDate;
  });
}