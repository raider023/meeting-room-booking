import { randomUUID } from 'node:crypto';
import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import {
  BookingConflictError,
  BookingNotFoundError,
} from '../src/features/booking/domain/booking.errors.ts';
import type {
  BookingPayloadDTO,
  BookingResponseDTO,
} from '../src/features/booking/infrastructure/api/booking.dto.ts';
import type { IBookingStorage } from './booking-storage.ts';

// Проверка и запись выполняются одним SQL-запросом, в том числе при одновременных запросах.
const available = `NOT EXISTS (
  SELECT 1 FROM bookings
  WHERE date = :date AND id <> :id AND start < :end AND end > :start
)`;

function toBooking(row: Record<string, SQLOutputValue>): BookingResponseDTO {
  return {
    id: String(row.id),
    date: String(row.date),
    start: String(row.start),
    end: String(row.end),
    title: typeof row.title === 'string' ? row.title : undefined,
  };
}

export class BookingDatabase implements IBookingStorage {
  private readonly db: DatabaseSync;

  constructor(filename: string) {
    this.db = new DatabaseSync(filename);
    this.db.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        start TEXT NOT NULL,
        end TEXT NOT NULL,
        title TEXT
      ) STRICT;
      CREATE INDEX IF NOT EXISTS booking_schedule ON bookings(date, start);
    `);
  }

  findByDate(date: string): BookingResponseDTO[] {
    return this.db
      .prepare('SELECT * FROM bookings WHERE date = ? ORDER BY start')
      .all(date)
      .map(toBooking);
  }

  get(id: string): BookingResponseDTO {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!row) {
      throw new BookingNotFoundError('Бронь не найдена');
    }
    return toBooking(row);
  }

  save(payload: BookingPayloadDTO, editingId?: string): BookingResponseDTO {
    const id = editingId ?? randomUUID();
    const query =
      editingId === undefined
        ? `INSERT INTO bookings (id, date, start, end, title)
         SELECT :id, :date, :start, :end, :title WHERE ${available}`
        : `UPDATE bookings SET date = :date, start = :start, end = :end, title = :title
         WHERE id = :id AND ${available}`;

    const result = this.db.prepare(query).run({ ...payload, id, title: payload.title ?? null });
    if (!result.changes) {
      if (editingId !== undefined) {
        this.get(editingId);
      }
      throw new BookingConflictError('Выбранное время пересекается с другой бронью');
    }
    return { ...payload, id };
  }

  delete(id: string): void {
    const result = this.db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
    if (!result.changes) {
      throw new BookingNotFoundError('Бронь не найдена');
    }
  }

  close(): void {
    this.db.close();
  }
}
