import { BookingConflictError, BookingNotFoundError } from '../../domain/booking.errors';
import type { BookingPayloadDTO, BookingResponseDTO } from '../api/booking.dto';
import type { IBookingStorage } from './booking-storage';

export class LocalBookingStorage implements IBookingStorage {
  constructor(
    private readonly storage: Storage,
    private readonly key = 'room_bookings_v1',
  ) {}

  findByDate(date: string): BookingResponseDTO[] {
    return (
      this.readAll()
        .filter((booking) => booking.date === date)
        // oxlint-disable-next-line unicorn/no-array-sort -- filter создаёт новый массив, целевой ES2022 не включает toSorted.
        .sort((a, b) => a.start.localeCompare(b.start))
    );
  }

  get(id: string): BookingResponseDTO {
    const found = this.readAll().find((booking) => booking.id === id);
    if (!found) {
      throw new BookingNotFoundError('Бронь не найдена в хранилище');
    }
    return found;
  }

  save(payload: BookingPayloadDTO, editingId?: string): BookingResponseDTO {
    const bookings = this.readAll();
    const index = bookings.findIndex((booking) => booking.id === editingId);
    if (editingId !== undefined && index === -1) {
      throw new BookingNotFoundError('Бронь не найдена в хранилище');
    }

    // Время хранится в формате HH:mm с ведущими нулями.
    const conflict = bookings.some(
      (other) =>
        other.id !== editingId &&
        other.date === payload.date &&
        other.start < payload.end &&
        payload.start < other.end,
    );
    if (conflict) {
      throw new BookingConflictError('Выбранное время пересекается с другой бронью');
    }

    const record = { ...payload, id: editingId ?? crypto.randomUUID() };
    if (index === -1) {
      bookings.push(record);
    } else {
      bookings[index] = record;
    }
    this.storage.setItem(this.key, JSON.stringify(bookings));
    return record;
  }

  delete(id: string): void {
    const bookings = this.readAll();
    const remaining = bookings.filter((booking) => booking.id !== id);
    if (remaining.length === bookings.length) {
      throw new BookingNotFoundError('Бронь не найдена в хранилище');
    }
    this.storage.setItem(this.key, JSON.stringify(remaining));
  }

  private readAll(): BookingResponseDTO[] {
    const raw = this.storage.getItem(this.key);
    if (!raw) {
      return [];
    }
    try {
      const records: unknown = JSON.parse(raw);
      return Array.isArray(records) ? (records as BookingResponseDTO[]) : [];
    } catch {
      return [];
    }
  }
}
