import { setupWorker } from 'msw/browser';
import { createBookingHandlers } from '~/features/booking/infrastructure/mock/handlers';

export async function startMockApi(apiBaseUrl: string): Promise<void> {
  const worker = setupWorker(...createBookingHandlers(apiBaseUrl, window.localStorage));
  await worker.start({
    serviceWorker: { url: import.meta.env.BASE_URL + 'mockServiceWorker.js' },
    onUnhandledRequest: 'bypass',
    quiet: true,
  });
}
