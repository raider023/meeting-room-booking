import { setupServer } from 'msw/node';
import { afterAll, afterEach, assert, beforeAll, describe, expect, it } from 'vitest';
import { FetchApiClient } from '~/shared/lib/apiClient';
import { LuxonDateTimeService } from '~/shared/lib/datetime';
import { bookingConstraints, bookingTimeZone } from '../booking.config';
import { createBookingModule } from '../booking.module';
import { BookingConflictError, BookingNotFoundError } from '../domain/booking.errors';
import { ApiBookingRepository } from '../infrastructure/api/api-booking.repository';
import type { BookingResponseDTO } from '../infrastructure/api/booking.dto';
import { BookingApiMapper } from '../infrastructure/api/booking.mapper';
import { createBookingHandlers } from '../infrastructure/mock/handlers';
import { BookingStore } from '../ui/booking.store';

describe('MSW и localStorage', () => {
  const apiBaseUrl = '/api';
  const server = setupServer(...createBookingHandlers(apiBaseUrl, localStorage));
  const client = new FetchApiClient(window.location.origin + apiBaseUrl);
  const dt = new LuxonDateTimeService(bookingTimeZone);
  const repository = new ApiBookingRepository(client, new BookingApiMapper(dt), dt);
  const today = dt.toDateString(dt.now());
  const date = dt.addDays(today, 1);
  const slot = { date, start: '10:00', end: '11:00', title: 'Планирование' };
  const start = dt.fromDateAndTime(date, slot.start);
  const draft = { slot: { start, end: dt.fromDateAndTime(date, slot.end) }, title: slot.title };

  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => {
    localStorage.removeItem('room_bookings_v1');
  });
  afterAll(() => server.close());

  it('сохраняет встречу после пересоздания обработчиков, переносит и удаляет её', async () => {
    const created = await repository.create(draft);
    expect(created).toMatchObject(draft);
    expect(created.id).toBeTruthy();
    expect(localStorage.getItem('room_bookings_v1')).toContain(created.id);
    server.resetHandlers(...createBookingHandlers(apiBaseUrl, localStorage));
    expect(await repository.findByDate(start)).toEqual([created]);
    const next = dt.fromDateAndTime(dt.addDays(date, 1), '09:00');
    const changed = await repository.update({
      id: created.id,
      slot: { start: next, end: dt.addMinutes(next, 30) },
    });
    expect(changed.id).toEqual(created.id);
    expect(changed.title).toBeUndefined();
    expect(await repository.findByDate(start)).toEqual([]);
    expect(await repository.findByDate(next)).toEqual([changed]);
    await repository.delete(created.id);
    expect(await repository.findByDate(next)).toEqual([]);
    await expect(repository.delete(created.id)).rejects.toThrow(BookingNotFoundError);
    await expect(repository.update(created)).rejects.toThrow(BookingNotFoundError);
  });

  it('возвращает пустой список при повреждённом JSON в localStorage', async () => {
    localStorage.setItem('room_bookings_v1', '{invalid_json');
    expect(await repository.findByDate(start)).toEqual([]);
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
    await client.post('/bookings', { ...slot, date: dt.addDays(date, 1) });
    const list = await client.get<BookingResponseDTO[]>('/bookings', { date });
    expect(list.map((item) => item.start)).toEqual(['10:00', '11:00']);
  });

  it('сохраняет только одну бронь при одновременных запросах на одно время', async () => {
    const results = await Promise.allSettled([repository.create(draft), repository.create(draft)]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((result) => result.status === 'rejected');
    expect(failed?.reason).toBeInstanceOf(BookingConflictError);
    expect(await repository.findByDate(start)).toHaveLength(1);
  });

  it('разрешает соседние интервалы и сохраняет исходную бронь при конфликте PATCH', async () => {
    await repository.create(draft);
    const adjacent = { ...slot, start: '11:00', end: '12:00' };
    const saved = await client.post<BookingResponseDTO, typeof adjacent>('/bookings', adjacent);
    const path = `/bookings/${saved.id}`;
    await expect(client.patch(path, { start: '10:59' })).rejects.toMatchObject({ status: 409 });
    expect(await client.get(path)).toEqual(saved);
  });

  it('после конфликта сохраняет расписание, после переноса открывает новую дату', async () => {
    const target = dt.addDays(date, 1);
    const module = createBookingModule({
      repository,
      dateTime: dt,
      constraints: bookingConstraints,
    });
    const store = new BookingStore(module, dt, date);
    await client.post('/bookings', { ...slot, date: target });
    await store.submitCreate();
    const original = store.getState().bookings[0];
    assert.isDefined(original);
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
    await expect(client.post('/bookings', { ...slot, ...changes })).rejects.toMatchObject({
      status: 400,
    });
    expect(localStorage.getItem('room_bookings_v1')).toBeNull();
  });

  it('возвращает 400 при ошибке в дате и 404 для неизвестной брони', async () => {
    await expect(client.get('/bookings')).rejects.toMatchObject({ status: 400 });
    await expect(client.get('/bookings', { date: '2030-02-30' })).rejects.toMatchObject({
      status: 400,
    });
    await expect(client.get('/bookings/unknown')).rejects.toMatchObject({ status: 404 });
  });
});
