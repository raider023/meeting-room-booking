import { http } from 'msw';
import { LocalBookingStorage } from '../local-storage/local-booking-storage';
import { handleBookingRequest } from './booking-api';

export function createBookingHandlers(origin: string, storage: Storage) {
  const bookings = new LocalBookingStorage(storage);
  const endpoint = new URL('/api/bookings', origin).href;

  function handle(request: Request, id?: string) {
    return handleBookingRequest(bookings, {
      method: request.method,
      id,
      date: new URL(request.url).searchParams.get('date'),
      readBody: () => request.text(),
    });
  }

  return [
    http.all(endpoint, ({ request }) => handle(request)),
    http.all<{ id: string }>(endpoint + '/:id', ({ request, params }) =>
      handle(request, params.id),
    ),
  ];
}
