import type { DateTimePoint } from '~/shared/lib/datetime';
import type { Booking, BookingDraft } from '../domain/booking.models';
import type { IBookingReader, IBookingRule, IBookingWriter } from '../domain/booking.ports';

export class CreateBookingUseCase {
  constructor(
    private readonly writer: IBookingWriter,
    private readonly validator: IBookingRule,
  ) {}

  async execute(draft: BookingDraft): Promise<Booking> {
    await this.validator.validate({ slot: draft.slot });

    return this.writer.create(draft);
  }
}

export class UpdateBookingUseCase {
  constructor(
    private readonly writer: IBookingWriter,
    private readonly validator: IBookingRule,
  ) {}

  async execute(booking: Booking): Promise<Booking> {
    await this.validator.validate({
      slot: booking.slot,
      excludeBookingId: booking.id,
    });

    return this.writer.update(booking);
  }
}

export class DeleteBookingUseCase {
  constructor(private readonly writer: IBookingWriter) {}

  async execute(id: string): Promise<void> {
    return this.writer.delete(id);
  }
}

export class GetBookingsByDateUseCase {
  constructor(private readonly reader: IBookingReader) {}

  async execute(date: DateTimePoint): Promise<Booking[]> {
    return this.reader.findByDate(date);
  }
}
