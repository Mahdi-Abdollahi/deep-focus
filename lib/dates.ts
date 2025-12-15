// Date range: 22 Azar 1404 to 31 Tir 1405
// Converted to Gregorian: December 13, 2024 to July 22, 2025

export const START_DATE = new Date('2024-12-13');
export const END_DATE = new Date('2025-07-22');

export function getAllDatesInRange(): Date[] {
  const dates: Date[] = [];
  const currentDate = new Date(START_DATE);
  
  while (currentDate <= END_DATE) {
    dates.push(new Date(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return dates;
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function parseDate(dateString: string): Date {
  return new Date(dateString);
}

export function getDaysElapsed(): number {
  const today = new Date();
  const start = new Date(START_DATE);
  
  if (today < start) return 0;
  if (today > END_DATE) {
    return Math.floor((END_DATE.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }
  
  return Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function getTotalDays(): number {
  return Math.floor((END_DATE.getTime() - START_DATE.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

