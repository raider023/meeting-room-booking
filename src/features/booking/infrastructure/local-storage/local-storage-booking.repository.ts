import type { DateTimePoint, IDateTimeOperations } from '~/shared/lib/datetime';
import type { Booking, BookingDraft } from '../../domain/booking.models';
import type { IBookingRepository } from '../../domain/booking.ports';
import type { BookingApiMapper } from '../api/booking.mapper';
import { LocalBookingStorage } from './local-booking-storage';

export class LocalStorageBookingRepository implements IBookingRepository {
  private readonly records: LocalBookingStorage;

  constructor(
    storageKey: string,
    private readonly mapper: BookingApiMapper,
    private readonly dt: IDateTimeOperations,
    storage: Storage = window.localStorage,
  ) {
    this.records = new LocalBookingStorage(storage, storageKey);
  }

  findByDate(date: DateTimePoint): Promise<Booking[]> {
    return Promise.resolve().then(() =>
      this.records.findByDate(this.dt.toDateString(date)).map((dto) => this.mapper.toDomain(dto)),
    );
  }

  create(draft: BookingDraft): Promise<Booking> {
    return Promise.resolve().then(() =>
      this.mapper.toDomain(this.records.save(this.mapper.toPayload(draft))),
    );
  }

  update(booking: Booking): Promise<Booking> {
    return Promise.resolve().then(() =>
      this.mapper.toDomain(this.records.save(this.mapper.toPayload(booking), booking.id)),
    );
  }

  delete(id: string): Promise<void> {
    return Promise.resolve().then(() => this.records.delete(id));
  }
}
