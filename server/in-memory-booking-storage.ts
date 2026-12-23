import { randomUUID } from 'node:crypto';
import {
  BookingConflictError,
  BookingNotFoundError,
} from '../src/features/booking/domain/booking.errors.ts';
import type {
  BookingPayloadDTO,
  BookingResponseDTO,
} from '../src/features/booking/infrastructure/api/booking.dto.ts';
import type { IBookingStorage } from './booking-storage.ts';

export class InMemoryBookingStorage implements IBookingStorage {
  private readonly bookings = new Map<string, BookingResponseDTO>();

  findByDate(date: string): BookingResponseDTO[] {
    return Array.from(this.bookings.values())
      .filter((booking) => booking.date === date)
      .toSorted((a, b) => a.start.localeCompare(b.start));
  }

  get(id: string): BookingResponseDTO {
    const booking = this.bookings.get(id);
    if (!booking) {
      throw new BookingNotFoundError('Бронь не найдена');
    }
    return booking;
  }

  save(payload: BookingPayloadDTO, editingId?: string): BookingResponseDTO {
    if (editingId !== undefined && !this.bookings.has(editingId)) {
      throw new BookingNotFoundError('Бронь не найдена');
    }

    // Время уже проверено в формате HH:mm. Проверка и запись идут без await.
    for (const other of this.bookings.values()) {
      if (
        other.id !== editingId &&
        other.date === payload.date &&
        other.start < payload.end &&
        payload.start < other.end
      ) {
        throw new BookingConflictError('Выбранное время пересекается с другой бронью');
      }
    }

    const booking = { ...payload, id: editingId ?? randomUUID() };
    this.bookings.set(booking.id, booking);
    return booking;
  }

  delete(id: string): void {
    if (!this.bookings.delete(id)) {
      throw new BookingNotFoundError('Бронь не найдена');
    }
  }
}
