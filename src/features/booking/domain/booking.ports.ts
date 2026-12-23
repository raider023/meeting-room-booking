import type { DateTimePoint } from '~/shared/lib/datetime';
import type { Booking, BookingDraft, TimeSlot } from './booking.models';

export interface IBookingReader {
  findByDate(date: DateTimePoint): Promise<Booking[]>;
}

export interface IBookingWriter {
  create(draft: BookingDraft): Promise<Booking>;
  update(booking: Booking): Promise<Booking>;
  delete(id: string): Promise<void>;
}

export interface IBookingRepository extends IBookingReader, IBookingWriter {}

export interface ValidationContext {
  readonly slot: TimeSlot;
  readonly excludeBookingId?: string;
}

export interface IBookingRule {
  validate(context: ValidationContext): Promise<void> | void;
}
