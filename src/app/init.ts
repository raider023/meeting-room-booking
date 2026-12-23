import {
  ApiBookingRepository,
  BookingApiMapper,
  bookingConstraints,
  bookingTimeZone,
  BookingStore,
  createBookingModule,
} from '~/features/booking';
import { FetchApiClient } from '~/shared/lib/apiClient';
import { LuxonDateTimeService } from '~/shared/lib/datetime';
import { apiBaseUrl } from './api';

export { bookingConstraints };

export const dateTime = new LuxonDateTimeService(bookingTimeZone);
const mapper = new BookingApiMapper(dateTime);
const repository = new ApiBookingRepository(new FetchApiClient(apiBaseUrl), mapper, dateTime);

const bookingModule = createBookingModule({
  repository,
  dateTime,
  constraints: bookingConstraints,
});

const todayString = dateTime.toDateString(dateTime.now());
export const bookingStore = new BookingStore(bookingModule, dateTime, todayString);
