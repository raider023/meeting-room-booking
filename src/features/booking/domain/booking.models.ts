import type { DateTimePoint, TimeOfDay } from '~/shared/lib/datetime';

export interface BookingConstraints {
  readonly workDayStart: TimeOfDay;
  readonly workDayEnd: TimeOfDay;
  readonly minDurationMinutes: number;
  readonly maxDurationMinutes: number;
}

export interface TimeSlot {
  readonly start: DateTimePoint;
  readonly end: DateTimePoint;
}

export interface BookingDraft {
  readonly slot: TimeSlot;
  readonly title?: string;
}

export interface Booking {
  readonly id: string;
  readonly slot: TimeSlot;
  readonly title?: string;
}
