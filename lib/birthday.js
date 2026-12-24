function getBirthdayAge(birthYear, currentYear = new Date().getFullYear()) {
  const year = Number(birthYear);
  if (!Number.isInteger(year) || year < 1900 || year > currentYear) return null;
  return currentYear - year;
}

function formatOrdinal(value) {
  const remainder = value % 100;
  if (remainder >= 11 && remainder <= 13) return `${value}th`;
  if (value % 10 === 1) return `${value}st`;
  if (value % 10 === 2) return `${value}nd`;
  if (value % 10 === 3) return `${value}rd`;
  return `${value}th`;
}

function getBirthdayGreeting(personName, birthYear, monthName, currentYear = new Date().getFullYear()) {
  const age = getBirthdayAge(birthYear, currentYear);
  const celebration = age === null
    ? `As you celebrate your birthday this ${monthName},`
    : `As you celebrate your ${formatOrdinal(age)} birthday this ${monthName},`;
  return `Dear ${personName}, ${celebration} we wish you joy, prosperity, and continued success. Thank you for being a valued client.`;
}

module.exports = {
  formatOrdinal,
  getBirthdayAge,
  getBirthdayGreeting,
};
