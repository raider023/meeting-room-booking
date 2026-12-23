import type { DateTimePoint, IDateTimeOperations } from '~/shared/lib/datetime';
import type { Booking, BookingConstraints } from './booking.models';

export interface TimelineBookedItem {
  readonly type: 'booked';
  readonly startLabel: string; // "09:30"
  readonly endLabel: string; // "10:00"
  readonly booking: Booking;
}

export interface TimelineFreeItem {
  readonly type: 'free';
  readonly startLabel: string; // "09:00"
  readonly endLabel: string; // "09:30"
  readonly startPoint: DateTimePoint;
  readonly endPoint: DateTimePoint;
}

export type TimelineItem = TimelineBookedItem | TimelineFreeItem;

export class ScheduleTimelineBuilder {
  constructor(
    private readonly constraints: BookingConstraints,
    private readonly dt: IDateTimeOperations,
  ) {}

  build(dateStr: string, bookings: readonly Booking[]): TimelineItem[] {
    const baseDate = this.dt.fromDateAndTime(dateStr, '00:00');
    const workStart = this.dt.setTimeOfDay(baseDate, this.constraints.workDayStart);
    const workEnd = this.dt.setTimeOfDay(baseDate, this.constraints.workDayEnd);

    const sorted = [...bookings].sort((a, b) => a.slot.start.timestamp - b.slot.start.timestamp);
    const items: TimelineItem[] = [];
    let cursor = workStart;

    for (const booking of sorted) {
      // Если между текущим курсором и началом брони есть свободный промежуток >= minDurationMinutes
      if (this.dt.isBefore(cursor, booking.slot.start)) {
        const gapMinutes = this.dt.diffInMinutes(cursor, booking.slot.start);
        if (gapMinutes >= this.constraints.minDurationMinutes) {
          items.push({
            type: 'free',
            startLabel: this.dt.toTimeString(cursor),
            endLabel: this.dt.toTimeString(booking.slot.start),
            startPoint: cursor,
            endPoint: booking.slot.start,
          });
        }
      }

      items.push({
        type: 'booked',
        startLabel: this.dt.toTimeString(booking.slot.start),
        endLabel: this.dt.toTimeString(booking.slot.end),
        booking,
      });

      if (this.dt.isBefore(cursor, booking.slot.end)) {
        cursor = booking.slot.end;
      }
    }

    // Проверяем свободное окно после последней брони до конца рабочего дня
    if (this.dt.isBefore(cursor, workEnd)) {
      const tailMinutes = this.dt.diffInMinutes(cursor, workEnd);
      if (tailMinutes >= this.constraints.minDurationMinutes) {
        items.push({
          type: 'free',
          startLabel: this.dt.toTimeString(cursor),
          endLabel: this.dt.toTimeString(workEnd),
          startPoint: cursor,
          endPoint: workEnd,
        });
      }
    }

    return items;
  }
}
