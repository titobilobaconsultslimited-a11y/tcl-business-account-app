const test = require('node:test');
const assert = require('node:assert/strict');
const { formatOrdinal, getBirthdayAge, getBirthdayGreeting } = require('../lib/birthday');

test('calculates ages and ordinal birthdays from the birth year', () => {
  assert.equal(getBirthdayAge(1995, 2026), 31);
  assert.equal(getBirthdayAge(2027, 2026), null);
  assert.equal(formatOrdinal(31), '31st');
  assert.equal(formatOrdinal(32), '32nd');
  assert.equal(formatOrdinal(33), '33rd');
  assert.equal(formatOrdinal(11), '11th');
  assert.equal(getBirthdayGreeting('Ada', 1995, 'December', 2026), 'Dear Ada, As you celebrate your 31st birthday this December, we wish you joy, prosperity, and continued success. Thank you for being a valued client.');
});
