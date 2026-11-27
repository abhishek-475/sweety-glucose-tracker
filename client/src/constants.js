export const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export function slotLabel(value) {
  return SLOTS.find((s) => s.value === value)?.label || value;
}

// Today's date as YYYY-MM-DD (local time)
export function todayString() {
  return new Date().toLocaleDateString('en-CA');
}