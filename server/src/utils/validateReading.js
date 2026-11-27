const { SLOTS } = require('../constants');

// Today's date as 'YYYY-MM-DD' in a fixed timezone (assumption: India time)
function todayString() {
  const tz = process.env.APP_TIMEZONE || 'Asia/Kolkata';
  return new Date().toLocaleDateString('en-CA', { timeZone: tz });
}

function isValidDateString(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

// Checks that need no database. Returns { error } or { data }.
function validateReadingInput({ value, slot, date }) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { error: 'Please enter a glucose value.' };
  }

  const number = Number(value);
  if (!Number.isInteger(number) || number < 40 || number > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (!slot || !SLOTS[slot]) {
    return { error: 'Please choose a valid time slot.' };
  }

  if (!isValidDateString(date)) {
    return { error: 'Please enter a valid date.' };
  }

  if (date > todayString()) {
    return { error: 'Date cannot be in the future.' };
  }

  return { data: { value: number, slot, date } };
}

module.exports = { validateReadingInput, todayString, isValidDateString };