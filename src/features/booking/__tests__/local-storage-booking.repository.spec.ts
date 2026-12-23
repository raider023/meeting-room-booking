import { beforeEach, describe, expect, it } from 'vitest';
import { LuxonDateTimeService as DateTimeService } from '~/shared/lib/datetime';
import { BookingConflictError, BookingNotFoundError } from '../domain/booking.errors.ts';
import type { BookingDraft } from '../domain/booking.models.ts';
import { BookingApiMapper } from '../infrastructure/api/booking.mapper.ts';
import { LocalStorageBookingRepository } from '../infrastructure/local-storage/local-storage-booking.repository.ts';

// Чистая in-memory реализация стандартного Web Storage API
function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('LocalStorageBookingRepository', () => {
  const dt = new DateTimeService('UTC');
  const mapper = new BookingApiMapper(dt);
  let storage: Storage;
  let repository: LocalStorageBookingRepository;

  const makeDraft = (date: string, start: string, end: string, title?: string): BookingDraft => ({
    slot: {
      start: dt.fromDateAndTime(date, start),
      end: dt.fromDateAndTime(date, end),
    },
    title,
  });

  beforeEach(() => {
    storage = createMemoryStorage();
    repository = new LocalStorageBookingRepository('test_bookings', mapper, dt, storage);
  });

  it('создает бронь, присваивает ей id и возвращает по дате', async () => {
    const draft = makeDraft('2026-12-23', '10:00', '11:00', 'Планерка');

    const created = await repository.create(draft);

    expect(created.id).toBeTruthy();
    expect(created.title).toBe('Планерка');
    expect(created.slot.start.timestamp).toBe(draft.slot.start.timestamp);

    const list = await repository.findByDate(dt.fromDateAndTime('2026-12-23', '00:00'));
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(created);
  });

  it('фильтрует брони строго по запрашиваемой дате', async () => {
    await repository.create(makeDraft('2026-12-23', '10:00', '11:00'));
    await repository.create(makeDraft('2026-12-24', '10:00', '11:00'));

    const list23 = await repository.findByDate(dt.fromDateAndTime('2026-12-23', '15:00'));
    expect(list23).toHaveLength(1);
    expect(dt.toDateString(list23[0]!.slot.start)).toBe('2026-12-23');
  });

  it('обновляет существующую бронь и сохраняет изменения', async () => {
    const created = await repository.create(makeDraft('2026-12-23', '10:00', '11:00', 'Старое'));

    const updated = await repository.update({
      id: created.id,
      slot: {
        start: dt.fromDateAndTime('2026-12-23', '10:30'),
        end: dt.fromDateAndTime('2026-12-23', '11:30'),
      },
      title: 'Новое',
    });

    expect(updated.title).toBe('Новое');
    expect(dt.toTimeString(updated.slot.start)).toBe('10:30');

    const list = await repository.findByDate(dt.fromDateAndTime('2026-12-23', '00:00'));
    expect(list).toHaveLength(1);
    expect(list[0]!.title).toBe('Новое');
  });

  it('выбрасывает BookingNotFoundError при попытке обновить или удалить несуществующую бронь', async () => {
    const fakeBooking = {
      id: 'non-existent-id',
      ...makeDraft('2026-12-23', '10:00', '11:00'),
    };

    await expect(repository.update(fakeBooking)).rejects.toThrow(BookingNotFoundError);
    await expect(repository.delete('non-existent-id')).rejects.toThrow(BookingNotFoundError);
  });

  it('удаляет бронь по id', async () => {
    const created = await repository.create(makeDraft('2026-12-23', '10:00', '11:00'));
    await repository.delete(created.id);

    const list = await repository.findByDate(dt.fromDateAndTime('2026-12-23', '00:00'));
    expect(list).toHaveLength(0);
  });

  it('эмулирует серверный конфликт (Правило 8) при пересечении слотов в хранилище', async () => {
    await repository.create(makeDraft('2026-12-23', '10:00', '11:00'));

    // Попытка создать пересекающуюся бронь напрямую в репозитории
    const conflictingDraft = makeDraft('2026-12-23', '10:30', '11:30');
    await expect(repository.create(conflictingDraft)).rejects.toThrow(BookingConflictError);

    // Но стык в стык проходит успешно
    const adjacentDraft = makeDraft('2026-12-23', '11:00', '12:00');
    await expect(repository.create(adjacentDraft)).resolves.toBeDefined();
  });

  it('устойчив к битому JSON в localStorage', async () => {
    storage.setItem('test_bookings', '{invalid_json');
    const list = await repository.findByDate(dt.fromDateAndTime('2026-12-23', '10:00'));
    expect(list).toEqual([]);
  });
});
