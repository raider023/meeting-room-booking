import { bookingConstraints, bookingTimeZone } from '../../booking.config.ts';
import {
  BookingConflictError,
  BookingNotFoundError,
  InvalidSlotError,
} from '../../domain/booking.errors.ts';
import { WorkingHoursRule, DurationRule, NotInPastRule } from '../../domain/booking.rules.ts';
import type { BookingPayloadDTO } from '../api/booking.dto.ts';
import { LuxonDateTimeService } from '../../../../shared/lib/datetime/luxon-datetime.service.ts';
import { DomainError } from '../../../../shared/lib/errors/index.ts';
import type { IBookingStorage } from './booking-storage.ts';

const dt = new LuxonDateTimeService(bookingTimeZone);
const rules = [
  new WorkingHoursRule(bookingConstraints, dt),
  new DurationRule(bookingConstraints, dt),
  new NotInPastRule(dt, dt),
];
const timeFormat = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseDate(date: unknown): string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new InvalidSlotError('Укажите дату в формате YYYY-MM-DD');
  }
  dt.fromDateAndTime(date, '00:00');
  return date;
}

function parsePayload(values: Record<string, unknown>): BookingPayloadDTO {
  const date = parseDate(values.date);
  const { start, end, title } = values;
  if (
    typeof start !== 'string' ||
    !timeFormat.test(start) ||
    typeof end !== 'string' ||
    !timeFormat.test(end)
  ) {
    throw new InvalidSlotError('Укажите время в формате HH:mm');
  }
  if (title !== undefined && typeof title !== 'string') {
    throw new InvalidSlotError('Название должно быть строкой');
  }

  const slot = {
    start: dt.fromDateAndTime(date, start),
    end: dt.fromDateAndTime(date, end),
  };
  for (const rule of rules) {
    rule.validate({ slot });
  }

  return { date, start, end, title: title?.trim() || undefined };
}

function parseBody(text: string): Record<string, unknown> {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new InvalidSlotError('Некорректный JSON');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new InvalidSlotError('Ожидается объект бронирования');
  }

  return body as Record<string, unknown>;
}

interface BookingRequest {
  method: string;
  id?: string;
  date: string | null;
  readBody: () => Promise<string>;
}

export async function handleBookingRequest(
  storage: IBookingStorage,
  { method, id, date, readBody }: BookingRequest,
): Promise<Response> {
  try {
    if (method === 'GET') {
      return Response.json(id ? storage.get(id) : storage.findByDate(parseDate(date)));
    }
    if (!id && method === 'POST') {
      const payload = parsePayload(parseBody(await readBody()));
      return Response.json(storage.save(payload), { status: 201 });
    }
    if (id && method === 'PATCH') {
      const changes = parseBody(await readBody());
      const payload = parsePayload({ ...storage.get(id), ...changes });
      return Response.json(storage.save(payload, id));
    }
    if (id && method === 'DELETE') {
      storage.delete(id);
      return new Response(null, { status: 204 });
    }

    return Response.json(
      { message: 'Метод не поддерживается' },
      { status: 405, headers: { Allow: id ? 'GET, PATCH, DELETE' : 'GET, POST' } },
    );
  } catch (error) {
    if (error instanceof BookingNotFoundError) {
      return Response.json({ message: error.message }, { status: 404 });
    }
    if (error instanceof BookingConflictError) {
      return Response.json({ message: error.message }, { status: 409 });
    }
    if (error instanceof DomainError) {
      return Response.json({ message: error.message }, { status: 400 });
    }
    return Response.json({ message: 'Ошибка хранилища бронирований' }, { status: 500 });
  }
}
