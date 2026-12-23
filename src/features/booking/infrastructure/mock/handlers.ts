import { http } from 'msw';
import { handleBookingRequest } from './booking-api';
import { LocalBookingStorage } from './local-booking-storage';

export function createBookingHandlers(apiBaseUrl: string, storage: Storage) {
  const bookings = new LocalBookingStorage(storage);
  const endpoint = apiBaseUrl + '/bookings';

  return [
    http.all(endpoint, ({ request }) => handleBookingRequest(bookings, request)),
    http.all<{ id: string }>(endpoint + '/:id', ({ request, params }) =>
      handleBookingRequest(bookings, request, params.id),
    ),
  ];
}
