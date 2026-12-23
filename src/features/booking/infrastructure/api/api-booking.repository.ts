import type { IApiClient } from '~/shared/lib/apiClient';
import { ApiError } from '~/shared/lib/apiClient';
import type { DateTimePoint, IDateTimeOperations } from '~/shared/lib/datetime';
import { BookingConflictError, BookingNotFoundError } from '../../domain/booking.errors';
import type { Booking, BookingDraft } from '../../domain/booking.models';
import type { IBookingRepository } from '../../domain/booking.ports';
import type { BookingPayloadDTO, BookingResponseDTO } from './booking.dto';
import type { BookingApiMapper } from './booking.mapper';

export class ApiBookingRepository implements IBookingRepository {
  private readonly endpoint = '/api/bookings';

  constructor(
    private readonly apiClient: IApiClient,
    private readonly mapper: BookingApiMapper,
    private readonly dt: IDateTimeOperations,
  ) {}

  async findByDate(date: DateTimePoint): Promise<Booking[]> {
    const dateParam = this.dt.toDateString(date);
    const dtos = await this.apiClient.get<BookingResponseDTO[]>(this.endpoint, { date: dateParam });
    return dtos.map((dto) => this.mapper.toDomain(dto));
  }

  async create(draft: BookingDraft): Promise<Booking> {
    try {
      const payload = this.mapper.toPayload(draft);
      const createdDto = await this.apiClient.post<BookingResponseDTO, BookingPayloadDTO>(
        this.endpoint,
        payload,
      );
      return this.mapper.toDomain(createdDto);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async update(booking: Booking): Promise<Booking> {
    try {
      const payload = this.mapper.toPayload(booking);
      const updatedDto = await this.apiClient.patch<BookingResponseDTO, BookingPayloadDTO>(
        `${this.endpoint}/${booking.id}`,
        payload,
      );
      return this.mapper.toDomain(updatedDto);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.apiClient.delete(`${this.endpoint}/${id}`);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private handleWriteError(error: unknown): never {
    if (error instanceof ApiError) {
      if (error.status === 409) {
        throw new BookingConflictError(
          'Слот только что был занят. Расписание обновлено, выберите другое время.',
        );
      }
      if (error.status === 404) {
        throw new BookingNotFoundError('Бронь не найдена на сервере');
      }
    }
    throw error;
  }
}
