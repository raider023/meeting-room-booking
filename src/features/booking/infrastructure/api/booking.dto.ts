export interface BookingResponseDTO {
  readonly id: string;
  readonly date: string; // YYYY-MM-DD
  readonly start: string; // HH:mm
  readonly end: string; // HH:mm
  readonly title?: string;
}

export interface BookingPayloadDTO {
  readonly date: string; // YYYY-MM-DD
  readonly start: string; // HH:mm
  readonly end: string; // HH:mm
  readonly title?: string;
}
