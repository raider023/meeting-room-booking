import type { BookingPayloadDTO, BookingResponseDTO } from '../api/booking.dto.ts';

export interface IBookingStorage {
  findByDate(date: string): BookingResponseDTO[];
  get(id: string): BookingResponseDTO;
  save(payload: BookingPayloadDTO, editingId?: string): BookingResponseDTO;
  delete(id: string): void;
}
