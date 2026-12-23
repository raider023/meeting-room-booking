import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import { createBookingApi } from './booking-api.ts';
import type { IBookingStorage } from './booking-storage.ts';
import { InMemoryBookingStorage } from './in-memory-booking-storage.ts';

async function createStorage(server: ViteDevServer | PreviewServer): Promise<IBookingStorage> {
  if (server.config.mode !== 'sqlite') {
    return new InMemoryBookingStorage();
  }

  const { BookingDatabase } = await import('./booking-database.ts');
  const directory = join(server.config.root, '.data');
  mkdirSync(directory, { recursive: true });
  const db = new BookingDatabase(join(directory, 'bookings.sqlite'));
  server.httpServer?.once('close', () => db.close());
  return db;
}

async function registerBookingApi(server: ViteDevServer | PreviewServer): Promise<void> {
  const api = createBookingApi(await createStorage(server));
  server.middlewares.use('/booking-api.json', (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ mode: server.config.mode }));
  });
  server.middlewares.use('/api/bookings', (req, res) => {
    void api(req, res);
  });
}

export const bookingPlugin: Plugin = {
  name: 'booking-api',
  apply: (_, { command, mode }) => command === 'serve' && (mode === 'memory' || mode === 'sqlite'),
  configureServer: registerBookingApi,
  configurePreviewServer: registerBookingApi,
};
