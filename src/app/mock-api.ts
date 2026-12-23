import { setupWorker } from 'msw/browser';
import { createBookingHandlers } from '~/features/booking/infrastructure/mock/handlers';

export async function startMockApi(): Promise<void> {
  const worker = setupWorker(...createBookingHandlers(window.location.origin, window.localStorage));
  await worker.start({
    serviceWorker: { url: import.meta.env.BASE_URL + 'mockServiceWorker.js' },
    onUnhandledRequest: 'bypass',
    quiet: true,
  });
}
