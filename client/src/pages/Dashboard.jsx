import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import api, { getErrorMessage } from '../api';
import ReadingForm from '../components/ReadingForm';
import { SLOTS, slotLabel, todayString } from '../constants';

const SLOT_ORDER = SLOTS.map((s) => s.value);

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [date, setDate] = useState(todayString());
  const [readings, setReadings] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReadings = useCallback(async () => {
    if (!date) {
      setReadings([]);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/readings', { params: { date } });
      const sorted = [...data.readings].sort(
        (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)
      );
      setReadings(sorted);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [date]);

  // Reload whenever the date changes
  useEffect(() => {
    setEditing(null);
    loadReadings();
  }, [loadReadings]);

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${slotLabel(reading.slot)} reading?`)) return;
    try {
      await api.delete(`/readings/${reading.id}`);
      if (editing?.id === reading.id) setEditing(null);
      loadReadings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function handleSaved() {
    setEditing(null);
    loadReadings();
  }

  return (
    <>
      <div className="header">
        <div>
          <h1>Sweety</h1>
          <span>Hello, {user.name}</span>
        </div>
        <button className="secondary" onClick={logout}>
          Log out
        </button>
      </div>

      <div className="card">
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      <div className="card">
        <ReadingForm
          date={date}
          editing={editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      </div>

      <div className="card">
        <h2>Readings for {date || '...'}</h2>

        {error && <div className="error">{error}</div>}

        {loading ? (
          <p>Loading...</p>
        ) : readings.length === 0 ? (
          <p className="empty">No readings for this date yet.</p>
        ) : (
          <ul className="reading-list">
            {readings.map((r) => (
              <li key={r.id} className="reading-item">
                <div>
                  <strong>{slotLabel(r.slot)}</strong>
                  <div>{r.value} mg/dl</div>
                </div>
                <div className="actions">
                  <button className="small secondary" onClick={() => setEditing(r)}>
                    Edit
                  </button>
                  <button className="small danger" onClick={() => handleDelete(r)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}