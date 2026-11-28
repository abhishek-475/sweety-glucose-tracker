const bcrypt = require('bcryptjs');
const pool = require('../src/db');
const { SLOTS } = require('../src/constants');
const { todayString } = require('../src/utils/validateReading');
const { getPreviousMonthRange } = require('../src/utils/dateRanges');

const DEMO = {
  name: 'Demo Patient',
  email: 'demo@sweety.com',
  password: 'Demo@1234',
};

const SLOT_ORDER = Object.keys(SLOTS);
const BASE_VALUE = {
  morning: 95,
  after_breakfast: 150,
  after_lunch: 135,
  after_dinner: 145,
};
const READINGS_PER_DAY = [4, 3, 2, 4, 3, 3, 2];

function addDays(dateString, days) {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Same input always gives the same sample data
function buildReadings(from, to) {
  const readings = [];
  let day = 0;

  for (let date = from; date <= to; date = addDays(date, 1), day += 1) {
    const count = READINGS_PER_DAY[day % READINGS_PER_DAY.length];
    const start = day % SLOT_ORDER.length;
    const slots = [];
    for (let k = 0; k < count; k += 1) {
      slots.push(SLOT_ORDER[(start + k) % SLOT_ORDER.length]);
    }

    slots.forEach((slot) => {
      const slotIndex = SLOT_ORDER.indexOf(slot);
      const variation = ((day * 37 + slotIndex * 17) % 41) - 15;
      readings.push({ date, slot, value: BASE_VALUE[slot] + variation });
    });
  }

  return readings;
}

async function seed() {
  const today = todayString();
  const from = getPreviousMonthRange(today).from;

  const passwordHash = await bcrypt.hash(DEMO.password, 10);

  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO.name, DEMO.email, passwordHash]
  );
  const userId = rows[0].id;

  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const readings = buildReadings(from, today);
  for (const r of readings) {
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)`,
      [userId, r.date, r.slot, r.value]
    );
  }

  console.log(`Seeded ${readings.length} readings for ${DEMO.email} (${from} to ${today}).`);
  console.log(`Login: ${DEMO.email} / ${DEMO.password}`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());