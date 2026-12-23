import type { DateTimePoint, IDateTimeOperations } from '../../../../shared/lib/datetime';
import { BookingConflictError, BookingNotFoundError } from '../../domain/booking.errors';
import type { Booking, BookingDraft } from '../../domain/booking.models';
import type { IBookingRepository } from '../../domain/booking.ports';
import type { BookingResponseDTO } from '../api/booking.dto';
import type { BookingApiMapper } from '../api/booking.mapper';

export class LocalStorageBookingRepository implements IBookingRepository {
  constructor(
    private readonly storageKey: string,
    private readonly mapper: BookingApiMapper,
    private readonly dt: IDateTimeOperations,
    private readonly storage: Storage = window.localStorage,
  ) {}

  findByDate(date: DateTimePoint): Promise<Booking[]> {
    const targetDate = this.dt.toDateString(date);
    const result = this.readAll()
      .filter((dto) => dto.date === targetDate)
      .map((dto) => this.mapper.toDomain(dto));

    return Promise.resolve(result);
  }

  create(draft: BookingDraft): Promise<Booking> {
    try {
      const allDtos = this.readAll();
      this.ensureNoConflict(allDtos, draft);

      const createdDto: BookingResponseDTO = {
        id: this.generateId(),
        ...this.mapper.toPayload(draft),
      };

      this.writeAll([...allDtos, createdDto]);
      return Promise.resolve(this.mapper.toDomain(createdDto));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  update(booking: Booking): Promise<Booking> {
    try {
      const allDtos = this.readAll();
      const index = allDtos.findIndex((dto) => dto.id === booking.id);

      if (index === -1) {
        throw new BookingNotFoundError('Бронь не найдена в хранилище');
      }

      this.ensureNoConflict(allDtos, booking, booking.id);

      const updatedDto: BookingResponseDTO = {
        id: booking.id,
        ...this.mapper.toPayload(booking),
      };

      const nextDtos = [...allDtos];
      nextDtos[index] = updatedDto;
      this.writeAll(nextDtos);

      return Promise.resolve(this.mapper.toDomain(updatedDto));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  delete(id: string): Promise<void> {
    const allDtos = this.readAll();
    if (!allDtos.some((dto) => dto.id === id)) {
      return Promise.reject(new BookingNotFoundError('Бронь не найдена в хранилище'));
    }

    this.writeAll(allDtos.filter((dto) => dto.id !== id));
    return Promise.resolve();
  }

  private ensureNoConflict(
    allDtos: BookingResponseDTO[],
    candidate: BookingDraft,
    excludeId?: string,
  ): void {
    const candidateDate = this.dt.toDateString(candidate.slot.start);
    const sameDayBookings = allDtos
      .filter((dto) => dto.date === candidateDate && dto.id !== excludeId)
      .map((dto) => this.mapper.toDomain(dto));

    const hasConflict = sameDayBookings.some(
      (b) =>
        this.dt.isBefore(candidate.slot.start, b.slot.end) &&
        this.dt.isBefore(b.slot.start, candidate.slot.end),
    );

    if (hasConflict) {
      throw new BookingConflictError(
        'Слот только что был занят. Расписание обновлено, выберите другое время.',
      );
    }
  }

  private readAll(): BookingResponseDTO[] {
    const raw = this.storage.getItem(this.storageKey);
    if (!raw) {
      return [];
    }
    try {
      return JSON.parse(raw) as BookingResponseDTO[];
    } catch {
      return [];
    }
  }

  private writeAll(items: BookingResponseDTO[]): void {
    this.storage.setItem(this.storageKey, JSON.stringify(items));
  }

  private generateId(): string {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
