import type { Booking } from '../domain/booking.models';

export interface BookingFormValues {
  readonly date: string; // YYYY-MM-DD
  readonly start: string; // HH:mm
  readonly end: string; // HH:mm
  readonly title: string;
}

export interface FormSubmissionState {
  readonly values: BookingFormValues;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly isConflictError: boolean;
}

export interface InlineEditState extends FormSubmissionState {
  readonly bookingId: string;
}

export interface BookingStoreState {
  readonly selectedDate: string;
  readonly bookings: readonly Booking[];
  readonly isLoadingList: boolean;
  readonly listError: string | null;
  readonly createForm: FormSubmissionState;
  readonly editingItem: InlineEditState | null;
}

export type StateListener = (state: BookingStoreState) => void;
