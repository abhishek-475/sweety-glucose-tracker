import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { SLOTS } from '../constants';

export default function ReadingForm({ date, editing, onSaved, onCancel }) {
  const [slot, setSlot] = useState(SLOTS[0].value);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Fill the form when editing, reset it otherwise
  useEffect(() => {
    if (editing) {
      setSlot(editing.slot);
      setValue(String(editing.value));
    } else {
      setSlot(SLOTS[0].value);
      setValue('');
    }
    setError('');
  }, [editing]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = { date, slot, value };
      if (editing) {
        await api.put(`/readings/${editing.id}`, body);
      } else {
        await api.post('/readings', body);
      }
      setValue('');
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>

      {error && <div className="error">{error}</div>}

      {/* noValidate: let the server's clear messages show instead of browser popups */}
      <form onSubmit={handleSubmit} noValidate>
        <label>
          Time slot
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Glucose value (mg/dl)
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 110"
          />
        </label>

        <div className="actions">
          <button type="submit" disabled={loading}>
            {loading ? 'Saving...' : editing ? 'Save changes' : 'Add reading'}
          </button>
          {editing && (
            <button type="button" className="secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}