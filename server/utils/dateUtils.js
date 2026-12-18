/**
 * Parses a date string or Date into UTC midnight (00:00:00.000Z) for consistent day-level comparisons.
 */
const toUtcDayStart = (input) => {
  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
};

/**
 * Returns the UTC end-of-day (23:59:59.999Z) for a given date input.
 */
const toUtcDayEnd = (input) => {
  const start = toUtcDayStart(input);
  if (!start) return null;
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
};

/**
 * Returns today's UTC day start and end boundaries.
 */
const getTodayUtcBounds = () => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  return { start, end };
};

module.exports = {
  toUtcDayStart,
  toUtcDayEnd,
  getTodayUtcBounds,
};
