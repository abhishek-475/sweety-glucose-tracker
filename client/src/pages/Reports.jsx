import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { todayString } from '../constants';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-10-15' -> '15 Oct 2026' (no Date object, so no timezone surprises)
function formatDate(s) {
  const [y, m, d] = s.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

function formatRange(from, to) {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
}

function StatsCard({ title, report, children }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <p className="range">{formatRange(report.from, report.to)}</p>

      {report.count === 0 ? (
        <p className="empty">No readings for this period yet.</p>
      ) : (
        <>
          <div className="stats">
            <div className="stat">
              <span>Highest</span>
              <strong>{report.highest}</strong>
            </div>
            <div className="stat">
              <span>Lowest</span>
              <strong>{report.lowest}</strong>
            </div>
            <div className="stat">
              <span>Average</span>
              <strong>{report.average.toFixed(1)}</strong>
            </div>
            <div className="stat">
              <span>Readings</span>
              <strong>{report.count}</strong>
            </div>
          </div>
          <p className="unit">Values in mg/dl</p>
        </>
      )}

      {children}
    </div>
  );
}

export default function Reports() {
  const [date, setDate] = useState(todayString());
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!date) return;
    setLoading(true);
    api
      .get('/reports', { params: { date } })
      .then(({ data }) => {
        setReports(data);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [date]);

  return (
    <>
      <div className="card">
        <label>
          Selected date
          <input
            type="date"
            value={date}
            max={todayString()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && !reports && <p>Loading...</p>}

      {reports && (
        <>
          <StatsCard title="Daily report" report={reports.daily}>
            {reports.daily.readings.length > 0 && (
              <ul className="reading-list">
                {reports.daily.readings.map((r) => (
                  <li key={r.id} className="reading-item">
                    <strong>{r.slotLabel}</strong>
                    <span>{r.value} mg/dl</span>
                  </li>
                ))}
              </ul>
            )}
          </StatsCard>

          <StatsCard title="Month-to-date report" report={reports.monthToDate} />
          <StatsCard title="Monthly report (previous month)" report={reports.monthly} />
        </>
      )}
    </>
  );
}