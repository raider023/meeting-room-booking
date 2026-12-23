// @vitest-environment node
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, preview, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bookingConstraints, bookingTimeZone } from '../../src/features/booking/booking.config';
import { createBookingModule } from '../../src/features/booking/booking.module';
import { BookingStore } from '../../src/features/booking/ui/booking.store';
import {
  BookingConflictError,
  BookingNotFoundError,
} from '../../src/features/booking/domain/booking.errors';
import { ApiBookingRepository } from '../../src/features/booking/infrastructure/api/api-booking.repository';
import { BookingApiMapper } from '../../src/features/booking/infrastructure/api/booking.mapper';
import type { BookingResponseDTO } from '../../src/features/booking/infrastructure/api/booking.dto';
import { FetchApiClient } from '../../src/shared/lib/apiClient';
import { LuxonDateTimeService } from '../../src/shared/lib/datetime';
import { bookingPlugin } from '../booking-plugin';

describe.each([
  { name: 'mock в памяти', mode: 'memory' },
  { name: 'SQLite', mode: 'sqlite' },
])('HTTP API бронирований ($name)', ({ mode }) => {
  const root = mkdtempSync(join(tmpdir(), 'booking-api-'));
  const dt = new LuxonDateTimeService(bookingTimeZone);
  const today = dt.toDateString(dt.now());
  const tomorrow = dt.addDays(today, 1);
  const slot = { date: tomorrow, start: '10:00', end: '11:00', title: 'Планирование' };
  let server: ViteDevServer;
  let client: FetchApiClient;
  let repository: ApiBookingRepository;

  beforeAll(async () => {
    server = await createServer({
      root,
      mode,
      configFile: false,
      plugins: [bookingPlugin],
      server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
      optimizeDeps: { noDiscovery: true },
      logLevel: 'error',
    });
    await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === 'string') {
      throw new Error('Не удалось запустить тестовый сервер');
    }
    const origin = `http://127.0.0.1:${address.port}`;
    client = new FetchApiClient(origin);
    repository = new ApiBookingRepository(
      new FetchApiClient(origin + '/api'),
      new BookingApiMapper(dt),
      dt,
    );
  });

  afterAll(async () => {
    await server?.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('сообщает клиенту, что запросы обслуживает сервер Vite', async () => {
    expect(await client.get('/booking-api.json')).toEqual({ mode });
  });

  it('создаёт, переносит и удаляет встречу через клиент приложения', async () => {
    const start = dt.fromDateAndTime(tomorrow, '10:00');
    const created = await repository.create({
      title: 'Встреча',
      slot: { start, end: dt.addMinutes(start, 60) },
    });
    expect(await repository.findByDate(start)).toEqual([created]);

    const next = dt.fromDateAndTime(dt.addDays(tomorrow, 1), '14:00');
    const updated = await repository.update({
      id: created.id,
      slot: { start: next, end: dt.addMinutes(next, 30) },
    });
    expect(updated.id).toBe(created.id);
    expect(updated.title).toBeUndefined();
    expect(await repository.findByDate(start)).toEqual([]);
    expect(await repository.findByDate(next)).toEqual([updated]);

    await repository.delete(created.id);
    expect(await repository.findByDate(next)).toEqual([]);
    await expect(repository.delete(created.id)).rejects.toThrow(BookingNotFoundError);
    await expect(repository.update(created)).rejects.toThrow(BookingNotFoundError);
  });

  it('изменяет только переданные поля и не конфликтует с самой бронью', async () => {
    const input = { ...slot, date: dt.addDays(today, 3) };
    const created = await client.post<BookingResponseDTO, typeof input>('/api/bookings', input);
    const path = `/api/bookings/${created.id}`;
    const changes = { title: 'Новый заголовок', end: '10:30' };
    const updated = await client.patch(path, changes);
    expect(updated).toEqual({ ...created, ...changes });
    expect(await client.get(path)).toEqual(updated);
  });

  it('после конфликта сохраняет исходное расписание, после переноса открывает новую дату', async () => {
    const source = dt.addDays(today, 6);
    const target = dt.addDays(today, 7);
    const module = createBookingModule({
      repository,
      dateTime: dt,
      constraints: bookingConstraints,
    });
    const store = new BookingStore(module, dt, source);
    await client.post('/api/bookings', { ...slot, date: target });
    await store.submitCreate();
    const original = store.getState().bookings[0];
    store.startInlineEdit(original);
    store.updateEditField('date', target);
    await store.submitInlineEdit();

    expect(store.getState().editingItem?.isConflictError).toBe(true);
    expect(store.getState().bookings).toEqual([original]);
    store.updateEditField('start', '11:00');
    store.updateEditField('end', '12:00');
    await store.submitInlineEdit();

    expect(store.getState().editingItem).toBeNull();
    expect(store.getState().selectedDate).toBe(target);
    expect(store.getState().createForm.values.date).toBe(target);
    expect(store.getState().bookings).toHaveLength(2);
    await store.deleteBooking(original.id);
    expect(store.getState().bookings).toHaveLength(1);
  });

  it('при одновременных запросах сохраняет только одну бронь на интервал', async () => {
    const start = dt.fromDateAndTime(dt.addDays(today, 4), '09:00');
    const draft = { slot: { start, end: dt.addMinutes(start, 120) } };
    const results = await Promise.allSettled([repository.create(draft), repository.create(draft)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((r) => r.status === 'rejected');
    expect(failed?.reason).toBeInstanceOf(BookingConflictError);
    expect(await repository.findByDate(start)).toHaveLength(1);
  });

  it('возвращает только встречи выбранного дня в порядке начала', async () => {
    const date = dt.addDays(today, 9);
    await client.post('/api/bookings', { ...slot, date, start: '13:00', end: '14:00' });
    await client.post('/api/bookings', { ...slot, date });
    await client.post('/api/bookings', { ...slot, date: dt.addDays(today, 10) });

    const bookings = await client.get<BookingResponseDTO[]>('/api/bookings', { date });
    expect(bookings.map((item) => item.start)).toEqual(['10:00', '13:00']);
  });

  it('сохраняет записи между экземплярами сервера только в режиме SQLite', async () => {
    const data = { ...slot, date: dt.addDays(today, 8) };
    const booking = await client.post<BookingResponseDTO, typeof data>('/api/bookings', data);
    const previewServer = await preview({
      root,
      mode,
      configFile: false,
      plugins: [bookingPlugin],
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    });
    try {
      const address = previewServer.httpServer.address();
      if (!address || typeof address === 'string') {
        throw new Error('Не удалось запустить предпросмотр');
      }
      const previewClient = new FetchApiClient(`http://127.0.0.1:${address.port}`);
      const persistent = mode === 'sqlite';
      expect(existsSync(join(root, '.data'))).toBe(persistent);
      const list = await previewClient.get('/api/bookings', { date: data.date });
      expect(list).toEqual(persistent ? [booking] : []);

      const other = { ...data, start: '11:00', end: '12:00' };
      const added = await previewClient.post<BookingResponseDTO, typeof other>(
        '/api/bookings',
        other,
      );
      expect(await client.get('/api/bookings', { date: data.date })).toEqual(
        persistent ? [booking, added] : [booking],
      );
    } finally {
      await previewServer.close();
    }
  });

  it('разрешает соседние интервалы и сохраняет старые данные при конфликте PATCH', async () => {
    const date = dt.addDays(today, 5);
    await client.post('/api/bookings', { ...slot, date });
    const adjacent = { ...slot, date, start: '11:00', end: '12:00' };
    const saved = await client.post<BookingResponseDTO, typeof adjacent>('/api/bookings', adjacent);
    const path = `/api/bookings/${saved.id}`;
    await expect(client.patch(path, { start: '10:59' })).rejects.toMatchObject({ status: 409 });
    expect(await client.get(path)).toEqual(saved);
  });

  it.each([
    { date: '2030-02-30' },
    { date: dt.addDays(today, -1) },
    { start: '08:59' },
    { start: '10:60' },
    { start: '11:00' },
    { end: '10:29' },
    { end: '12:01' },
    { title: 123 },
  ])('отклоняет некорректную бронь %j при прямой записи', async (changes) => {
    await expect(client.post('/api/bookings', { ...slot, ...changes })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('возвращает 400 при запросе без даты и 404 для неизвестной брони', async () => {
    await expect(client.get('/api/bookings')).rejects.toMatchObject({ status: 400 });
    await expect(client.get('/api/bookings/unknown')).rejects.toMatchObject({ status: 404 });
  });
});
