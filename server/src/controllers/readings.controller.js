const pool = require('../db');
const { SLOTS, MAX_READINGS_PER_DAY } = require('../constants');
const { validateReadingInput, isValidDateString } = require('../utils/validateReading');

const COLUMNS = 'id, reading_date, slot, value';

// Database checks: duplicate slot, then max readings per day.
// excludeId is used when editing, so a reading doesn't clash with itself.
async function checkDayRules(userId, { date, slot }, excludeId = 0) {
  const dup = await pool.query(
    `SELECT 1 FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4`,
    [userId, date, slot, excludeId]
  );
  if (dup.rowCount > 0) {
    const label = SLOTS[slot];
    const article = /^[AEIOU]/i.test(label) ? 'an' : 'a';
    return `You already have ${article} ${label} reading for this date.`;
  }

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
    [userId, date, excludeId]
  );
  if (count.rows[0].total >= MAX_READINGS_PER_DAY) {
    return 'You can add only 4 readings per day.';
  }

  return null;
}

function parseId(param) {
  const id = Number(param);
  return Number.isInteger(id) && id > 0 ? id : null;
}

exports.list = async (req, res) => {
  try {
    const { date } = req.query;
    let result;

    if (date) {
      if (!isValidDateString(date)) {
        return res.status(400).json({ error: 'Please enter a valid date.' });
      }
      result = await pool.query(
        `SELECT ${COLUMNS} FROM readings
         WHERE user_id = $1 AND reading_date = $2
         ORDER BY created_at`,
        [req.user.id, date]
      );
    } else {
      result = await pool.query(
        `SELECT ${COLUMNS} FROM readings
         WHERE user_id = $1
         ORDER BY reading_date DESC, id DESC`,
        [req.user.id]
      );
    }

    res.json({ readings: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};

exports.create = async (req, res) => {
  try {
    const { value, slot, date } = req.body;

    const result = validateReadingInput({ value, slot, date });
    if (result.error) return res.status(400).json({ error: result.error });

    const ruleError = await checkDayRules(req.user.id, result.data);
    if (ruleError) return res.status(400).json({ error: ruleError });

    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [req.user.id, result.data.date, result.data.slot, result.data.value]
    );

    res.status(201).json({ reading: rows[0] });
  } catch (err) {
    // Safety net: the database UNIQUE rule caught a duplicate
    if (err.code === '23505') {
      return res.status(400).json({ error: 'You already have a reading for this slot and date.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};

exports.update = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Reading not found.' });

    const owned = await pool.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (owned.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const { value, slot, date } = req.body;

    const result = validateReadingInput({ value, slot, date });
    if (result.error) return res.status(400).json({ error: result.error });

    const ruleError = await checkDayRules(req.user.id, result.data, id);
    if (ruleError) return res.status(400).json({ error: ruleError });

    const { rows } = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING ${COLUMNS}`,
      [result.data.date, result.data.slot, result.data.value, id, req.user.id]
    );

    res.json({ reading: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'You already have a reading for this slot and date.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};

exports.remove = async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Reading not found.' });

    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    res.json({ message: 'Reading deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};