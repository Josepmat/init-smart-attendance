/**
 * Local date and time helpers to avoid UTC vs local timezone mismatches.
 */

export const getLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseLocalDate = (dateStr: string): Date => {
  if (!dateStr) return new Date(NaN);
  const datePart = dateStr.split('T')[0];
  const parts = datePart.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
  }
  return new Date(dateStr);
};

export const parseLocalDateTime = (dateStr: string, timeStr: string): Date => {
  const base = parseLocalDate(dateStr);
  if (Number.isNaN(base.getTime())) return base;
  const [hours = 0, minutes = 0] = (timeStr || '00:00').split(':').map(Number);
  base.setHours(hours, minutes, 0, 0);
  return base;
};
