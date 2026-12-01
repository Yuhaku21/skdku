const TIME_ZONE = "Asia/Jakarta";

function getJakartaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(date, amount) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function getAttendanceSummary(attendanceDates, today = getJakartaDate()) {
  if (!isValidDate(today) || !Array.isArray(attendanceDates)
    || attendanceDates.some((date) => !isValidDate(date))) {
    throw new Error("Data absensi tidak valid.");
  }

  const attendedDates = new Set(attendanceDates);
  let date = attendedDates.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (attendedDates.has(date)) {
    streak += 1;
    date = addDays(date, -1);
  }

  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  const monday = addDays(today, -((weekday + 6) % 7));
  const week = Array.from({ length: 7 }, (_, index) => {
    const weekDate = addDays(monday, index);
    return {
      date: weekDate,
      checkedIn: attendedDates.has(weekDate),
      isToday: weekDate === today
    };
  });

  return { today, checkedInToday: attendedDates.has(today), streak, week };
}

module.exports = { getAttendanceSummary, getJakartaDate };
