export interface TimeOfDay {
  readonly hours: number; // 0..23
  readonly minutes: number; // 0..59
}

export interface DateTimePoint {
  readonly timestamp: number; // Unix ms
  readonly iso: string; // ISO 8601
}

export interface WeekDayInfo {
  readonly date: string; // YYYY-MM-DD
  readonly weekdayShort: string; // ПН, ВТ...
  readonly dayNumber: number; // 21, 22...
}

export interface IClock {
  now(): DateTimePoint;
}

export interface IDateTimeOperations {
  fromISO(iso: string): DateTimePoint;
  fromDateAndTime(date: string, time: string): DateTimePoint;
  toDateString(point: DateTimePoint): string;
  toTimeString(point: DateTimePoint): string;
  isSameDay(a: DateTimePoint, b: DateTimePoint): boolean;
  setTimeOfDay(base: DateTimePoint, time: TimeOfDay): DateTimePoint;
  addMinutes(point: DateTimePoint, minutes: number): DateTimePoint;
  diffInMinutes(start: DateTimePoint, end: DateTimePoint): number;
  isBefore(a: DateTimePoint, b: DateTimePoint): boolean;
  isSameOrBefore(a: DateTimePoint, b: DateTimePoint): boolean;
  addDays(dateStr: string, days: number): string;
  getWeekDays(dateStr: string): WeekDayInfo[];
  formatMonthYear(dateStr: string): string;
  formatFullDayTitle(dateStr: string): string;
}

export interface IDateTimeService extends IClock, IDateTimeOperations {}
