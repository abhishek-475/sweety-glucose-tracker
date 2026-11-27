// All dates are 'YYYY-MM-DD' strings. Date.UTC handles year changes
// (e.g. the month before January is December of the previous year).

function toDateString(d) {
  return d.toISOString().slice(0, 10);
}

function getMonthStart(date) {
  return `${date.slice(0, 7)}-01`;
}

function getPreviousMonthRange(date) {
  const [year, month] = date.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 2, 1));
  const end = new Date(Date.UTC(year, month - 1, 0)); // day 0 = last day of previous month
  return { from: toDateString(start), to: toDateString(end) };
}

module.exports = { getMonthStart, getPreviousMonthRange };