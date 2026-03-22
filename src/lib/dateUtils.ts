import { format, parse, parseISO, isValid } from 'date-fns';

/**
 * Format a date string (YYYY-MM-DD or ISO) to dd/MM/yyyy
 */
export function formatDateDDMMYYYY(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  try {
    const date = dateStr.includes('T') ? parseISO(dateStr) : parse(dateStr, 'yyyy-MM-dd', new Date());
    if (!isValid(date)) return dateStr;
    return format(date, 'dd/MM/yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Format a Date object to dd/MM/yyyy
 */
export function formatDateObjDDMMYYYY(date: Date): string {
  return format(date, 'dd/MM/yyyy');
}

/**
 * Format a date string to YYYY-MM-DD for form inputs
 */
export function toISODateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
