/**
 * Calendar days from today to an exam / attempt date.
 */

/**
 * Whole days until `YYYY-MM-DD`. Null when the date is missing or invalid.
 * Negative means the date has already passed.
 */
export function daysUntil(isoDate: string | null | undefined): number | null {
  const value = String(isoDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  const target = new Date(year, month - 1, day);
  if (Number.isNaN(target.getTime())) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/**
 * Greeting that matches the local hour.
 */
export function greetingForHour(hour: number): string {
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}
