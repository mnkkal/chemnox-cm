const pad = (value: number) => String(value).padStart(2, '0');

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Calendar day of an API date. The backend sends timestamps in UTC, so midnight
 * in India arrives as the previous evening and has to be read in local time.
 */
export function apiDay(value?: string | null) {
  if (!value) return '';
  if (!value.includes('T')) return value.slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value.slice(0, 10) : dayKey(date);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function monthLabel(date: Date) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** YYYY-MM-DD to "5 Jan 2027". */
export function shortDay(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]?.slice(0, 3)} ${year}`;
}

/** Time of an API date, or null when it is a plain day (stored as midnight). */
export function apiTime(value?: string | null) {
  if (!value?.includes('T')) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || (date.getHours() === 0 && date.getMinutes() === 0)) return null;
  return { hour: date.getHours(), minute: date.getMinutes() };
}

/** "09:30", for editing. */
export function clock(time: { hour: number; minute: number }) {
  return `${pad(time.hour)}:${pad(time.minute)}`;
}

/** "9:30 AM" */
export function timeLabel({ hour, minute }: { hour: number; minute: number }) {
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "09 AM" */
export function hourLabel(hour: number) {
  return `${pad(hour % 12 || 12)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function daysOfMonth(date: Date) {
  const count = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return Array.from({ length: count }, (_, index) => new Date(date.getFullYear(), date.getMonth(), index + 1));
}

/** First of the month `offset` months away, or today when that is the current month. */
export function shiftMonth(date: Date, offset: number) {
  const first = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const now = new Date();
  return first.getFullYear() === now.getFullYear() && first.getMonth() === now.getMonth() ? now : first;
}

export function weekday(date: Date) {
  return WEEKDAYS[(date.getDay() + 6) % 7];
}
