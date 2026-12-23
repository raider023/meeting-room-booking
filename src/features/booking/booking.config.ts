import type { BookingConstraints } from './domain/booking.models';

export const bookingTimeZone = 'Europe/Moscow';

export const bookingConstraints: BookingConstraints = {
  workDayStart: { hours: 9, minutes: 0 },
  workDayEnd: { hours: 18, minutes: 0 },
  minDurationMinutes: 30,
  maxDurationMinutes: 120,
};
