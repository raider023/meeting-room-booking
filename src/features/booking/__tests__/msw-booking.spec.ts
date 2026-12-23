import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FetchApiClient } from '~/shared/lib/apiClient';
import { LuxonDateTimeService } from '~/shared/lib/datetime';
import { bookingTimeZone } from '../booking.config';
import { BookingConflictError, BookingNotFoundError } from '../domain/booking.errors';
import { ApiBookingRepository } from '../infrastructure/api/api-booking.repository';
import type { BookingResponseDTO } from '../infrastructure/api/booking.dto';
import { BookingApiMapper } from '../infrastructure/api/booking.mapper';
import { createBookingHandlers } from '../infrastructure/mock/handlers';

describe('MSW и localStorage', () => {
  const origin = window.location.origin;
  const server = setupServer(...createBookingHandlers(origin, localStorage));
  const client = new FetchApiClient(origin + '/api');
  const dt = new LuxonDateTimeService(bookingTimeZone);
  const repository = new ApiBookingRepository(client, new BookingApiMapper(dt), dt);
  const date = dt.addDays(dt.toDateString(dt.now()), 1);
  const start = dt.fromDateAndTime(date, '10:00');
  const draft = { slot: { start, end: dt.addMinutes(start, 60) }, title: 'Планирование' };

  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    localStorage.removeItem('room_bookings_v1');
  });
  afterAll(() => server.close());

  it('сохраняет встречу после пересоздания обработчиков, переносит и удаляет её', async () => {
    const created = await repository.create(draft);
    expect(localStorage.getItem('room_bookings_v1')).toContain(created.id);
    server.resetHandlers(...createBookingHandlers(origin, localStorage));
    expect(await repository.findByDate(start)).toEqual([created]);
    const next = dt.fromDateAndTime(dt.addDays(date, 1), '09:00');
    const changed = await repository.update({
      id: created.id,
      slot: { start: next, end: dt.addMinutes(next, 30) },
    });
    expect(changed.title).toBeUndefined();
    expect(await repository.findByDate(start)).toEqual([]);
    expect(await repository.findByDate(next)).toEqual([changed]);
    await repository.delete(created.id);
    expect(await repository.findByDate(next)).toEqual([]);
    await expect(repository.delete(created.id)).rejects.toThrow(BookingNotFoundError);
  });

  it('читает прежние записи и поддерживает частичное обновление', async () => {
    const old = { id: 'existing', date, start: '11:00', end: '12:00', title: 'Встреча' };
    localStorage.setItem('room_bookings_v1', JSON.stringify([old]));
    expect(await client.get('/bookings/existing')).toEqual(old);
    expect(await client.patch('/bookings/existing', { end: '11:30' })).toEqual({
      ...old,
      end: '11:30',
    });
    await repository.create(draft);
    const list = await client.get<BookingResponseDTO[]>('/bookings', { date });
    expect(list.map((item) => item.start)).toEqual(['10:00', '11:00']);
  });

  it('отклоняет пересекающиеся запросы и оставляет исходную запись', async () => {
    const created = await repository.create(draft);
    await expect(repository.create(draft)).rejects.toThrow(BookingConflictError);
    expect(await repository.findByDate(start)).toEqual([created]);
  });

  it('проверяет данные при прямых запросах к API', async () => {
    await expect(
      client.post('/bookings', { date, start: '09:00', end: '09:29' }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(client.get('/bookings', { date: '2030-02-30' })).rejects.toMatchObject({
      status: 400,
    });
    expect(localStorage.getItem('room_bookings_v1')).toBeNull();
  });
});
