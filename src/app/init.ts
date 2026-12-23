import {
  BookingApiMapper,
  type BookingConstraints,
  BookingStore,
  createBookingModule,
  LocalStorageBookingRepository,
} from '~/features/booking';
import { LuxonDateTimeService } from '~/shared/lib/datetime';

export const dateTime = new LuxonDateTimeService('Europe/Moscow');
const mapper = new BookingApiMapper(dateTime);

const repository = new LocalStorageBookingRepository('room_bookings_v1', mapper, dateTime);

export const bookingConstraints: BookingConstraints = {
  workDayStart: { hours: 9, minutes: 30 },
  workDayEnd: { hours: 18, minutes: 30 },
  minDurationMinutes: 30,
  maxDurationMinutes: 120,
};

const bookingModule = createBookingModule({
  repository,
  dateTime,
  constraints: bookingConstraints,
});

const todayString = dateTime.toDateString(dateTime.now());
export const bookingStore = new BookingStore(bookingModule, dateTime, todayString);
