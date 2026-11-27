const pool = require('../db');
const { SLOTS } = require('../constants');
const { todayString, isValidDateString } = require('../utils/validateReading');
const { getMonthStart, getPreviousMonthRange } = require('../utils/dateRanges');

const SLOT_ORDER = Object.keys(SLOTS);

async function getStats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value), 1) AS average,
            COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );

  const row = rows[0];
  if (row.count === 0) {
    return { highest: null, lowest: null, average: null, count: 0 };
  }

  return {
    highest: row.highest,
    lowest: row.lowest,
    average: Number(row.average), // Postgres returns numeric as text
    count: row.count,
  };
}

async function getDailyReadings(userId, date) {
  const { rows } = await pool.query(
    `SELECT id, slot, value FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, date]
  );

  return rows
    .map((r) => ({ ...r, slotLabel: SLOTS[r.slot] }))
    .sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
}

exports.getReports = async (req, res) => {
  try {
    const date = req.query.date || todayString();

    if (!isValidDateString(date)) {
      return res.status(400).json({ error: 'Please enter a valid date.' });
    }

    const userId = req.user.id;
    const monthStart = getMonthStart(date);
    const previousMonth = getPreviousMonthRange(date);

    const [daily, monthToDate, monthly, readings] = await Promise.all([
      getStats(userId, date, date),
      getStats(userId, monthStart, date),
      getStats(userId, previousMonth.from, previousMonth.to),
      getDailyReadings(userId, date),
    ]);

    res.json({
      date,
      daily: { from: date, to: date, ...daily, readings },
      monthToDate: { from: monthStart, to: date, ...monthToDate },
      monthly: { from: previousMonth.from, to: previousMonth.to, ...monthly },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};