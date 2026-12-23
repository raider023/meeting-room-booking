import type { IncomingMessage, ServerResponse } from 'node:http';
import { InvalidSlotError } from '../src/features/booking/domain/booking.errors.ts';
import { handleBookingRequest } from '../src/features/booking/infrastructure/mock/booking-api.ts';
import type { IBookingStorage } from './booking-storage.ts';

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.from(chunk as Uint8Array);
    size += buffer.length;
    if (size > 64 * 1024) {
      req.resume();
      throw new InvalidSlotError('Слишком большой запрос');
    }
    chunks.push(buffer);
  }

  return Buffer.concat(chunks).toString('utf8');
}

export function createBookingApi(storage: IBookingStorage) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const response = await handleBookingRequest(storage, {
      method: req.method ?? 'GET',
      id: url.pathname.slice(1),
      date: url.searchParams.get('date'),
      readBody: () => readBody(req),
    });

    res.setHeader('Cache-Control', 'no-store');
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.writeHead(response.status).end(await response.text());
  };
}
