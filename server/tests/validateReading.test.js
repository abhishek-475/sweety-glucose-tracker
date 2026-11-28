const { validateReadingInput } = require('../src/utils/validateReading');

describe('validateReadingInput', () => {
  const base = { slot: 'morning', date: '2020-01-01' };

  test('requires a value', () => {
    expect(validateReadingInput({ ...base, value: '' }).error).toBe(
      'Please enter a glucose value.'
    );
    expect(validateReadingInput({ ...base }).error).toBe('Please enter a glucose value.');
  });

  test.each([39, 601, 100.5, 'abc'])('rejects invalid value %p', (value) => {
    expect(validateReadingInput({ ...base, value }).error).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test.each([40, 600, '95'])('accepts value %p', (value) => {
    expect(validateReadingInput({ ...base, value }).error).toBeUndefined();
  });

  test('rejects a future date', () => {
    expect(validateReadingInput({ ...base, value: 100, date: '2999-01-01' }).error).toBe(
      'Date cannot be in the future.'
    );
  });

  test('rejects an unknown slot', () => {
    expect(validateReadingInput({ ...base, value: 100, slot: 'midnight' }).error).toBe(
      'Please choose a valid time slot.'
    );
  });
});