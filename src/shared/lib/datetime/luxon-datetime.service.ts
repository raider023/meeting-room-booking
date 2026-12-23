import { DateTime } from 'luxon';
import type {
  DateTimePoint,
  IDateTimeService,
  TimeOfDay,
  WeekDayInfo,
} from './datetime.contracts.ts';
import { InvalidDateTimeFormatError } from './datetime.errors.ts';

export class LuxonDateTimeService implements IDateTimeService {
  constructor(private readonly zone: string = 'local') {}

  now(): DateTimePoint {
    return this.toPoint(DateTime.now().setZone(this.zone));
  }

  fromISO(iso: string): DateTimePoint {
    const dt = DateTime.fromISO(iso, { zone: this.zone });
    if (!dt.isValid) {
      throw new InvalidDateTimeFormatError(`Некорректный формат даты: ${iso}`);
    }
    return this.toPoint(dt);
  }

  fromDateAndTime(date: string, time: string): DateTimePoint {
    const dt = DateTime.fromISO(`${date}T${time}`, { zone: this.zone });
    if (!dt.isValid) {
      throw new InvalidDateTimeFormatError(`Некорректная дата или время: ${date} ${time}`);
    }
    return this.toPoint(dt);
  }

  toDateString(point: DateTimePoint): string {
    return this.fromPoint(point).toFormat('yyyy-MM-dd');
  }

  toTimeString(point: DateTimePoint): string {
    return this.fromPoint(point).toFormat('HH:mm');
  }

  isSameDay(a: DateTimePoint, b: DateTimePoint): boolean {
    return this.fromPoint(a).hasSame(this.fromPoint(b), 'day');
  }

  setTimeOfDay(base: DateTimePoint, time: TimeOfDay): DateTimePoint {
    const updated = this.fromPoint(base).set({
      hour: time.hours,
      minute: time.minutes,
      second: 0,
      millisecond: 0,
    });
    return this.toPoint(updated);
  }

  addMinutes(point: DateTimePoint, minutes: number): DateTimePoint {
    return this.toPoint(this.fromPoint(point).plus({ minutes }));
  }

  diffInMinutes(start: DateTimePoint, end: DateTimePoint): number {
    return this.fromPoint(end).diff(this.fromPoint(start), 'minutes').minutes;
  }

  isBefore(a: DateTimePoint, b: DateTimePoint): boolean {
    return a.timestamp < b.timestamp;
  }

  isSameOrBefore(a: DateTimePoint, b: DateTimePoint): boolean {
    return a.timestamp <= b.timestamp;
  }

  addDays(dateStr: string, days: number): string {
    const dt = DateTime.fromISO(dateStr, { zone: this.zone }).plus({ days });
    return dt.toFormat('yyyy-MM-dd');
  }

  getWeekDays(dateStr: string): WeekDayInfo[] {
    const current = DateTime.fromISO(dateStr, { zone: this.zone }).setLocale('ru');
    const monday = current.startOf('week');

    return Array.from({ length: 7 }, (_, index) => {
      const day = monday.plus({ days: index });
      return {
        date: day.toFormat('yyyy-MM-dd'),
        weekdayShort: day.toFormat('ccc').toUpperCase(),
        dayNumber: day.day,
      };
    });
  }

  formatMonthYear(dateStr: string): string {
    const dt = DateTime.fromISO(dateStr, { zone: this.zone }).setLocale('ru');
    const raw = dt.toFormat('LLLL yyyy');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  formatFullDayTitle(dateStr: string): string {
    const dt = DateTime.fromISO(dateStr, { zone: this.zone }).setLocale('ru');
    const raw = dt.toFormat('cccc, d MMMM');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  private toPoint(dt: DateTime): DateTimePoint {
    return { timestamp: dt.toMillis(), iso: dt.toISO()! };
  }

  private fromPoint(point: DateTimePoint): DateTime {
    return DateTime.fromMillis(point.timestamp, { zone: this.zone });
  }
}
