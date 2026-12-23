import type { IDateTimeOperations } from '~/shared/lib/datetime';
import type { Booking, BookingDraft } from '../../domain/booking.models';
import type { BookingPayloadDTO, BookingResponseDTO } from './booking.dto';

export class BookingApiMapper {
  constructor(private readonly dt: IDateTimeOperations) {}

  toDomain(dto: BookingResponseDTO): Booking {
    return {
      id: dto.id,
      slot: {
        start: this.dt.fromDateAndTime(dto.date, dto.start),
        end: this.dt.fromDateAndTime(dto.date, dto.end),
      },
      title: dto.title,
    };
  }

  toPayload(draft: BookingDraft): BookingPayloadDTO {
    return {
      date: this.dt.toDateString(draft.slot.start),
      start: this.dt.toTimeString(draft.slot.start),
      end: this.dt.toTimeString(draft.slot.end),
      title: draft.title ?? '',
    };
  }
}
