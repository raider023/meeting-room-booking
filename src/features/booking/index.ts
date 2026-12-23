export { createBookingModule } from './booking.module';
export { bookingConstraints, bookingTimeZone } from './booking.config';
export type { BookingModule } from './booking.module';

export {
  BookingConflictError,
  BookingNotFoundError,
  InvalidSlotError,
  PastTimeBookingError,
} from './domain/booking.errors';

export type { Booking, BookingConstraints, BookingDraft, TimeSlot } from './domain/booking.models';

export type { IBookingRepository } from './domain/booking.ports';
export { ScheduleTimelineBuilder } from './domain/booking.timeline';
export type { TimelineBookedItem, TimelineFreeItem, TimelineItem } from './domain/booking.timeline';

export { ApiBookingRepository } from './infrastructure/api/api-booking.repository';
export { BookingApiMapper } from './infrastructure/api/booking.mapper';
export { LocalStorageBookingRepository } from './infrastructure/local-storage/local-storage-booking.repository';

export { provideBookingContext, useBookingContext, useBookingState } from './ui/booking.context';
export type { BookingContext } from './ui/booking.context';
export { BookingStore } from './ui/booking.store';
export type {
  BookingFormValues,
  BookingStoreState,
  FormSubmissionState,
  InlineEditState,
} from './ui/booking.store.contracts';
export { default as BookingCreateSidebar } from './ui/BookingCreateSidebar.vue';
export { default as BookingList } from './ui/BookingList.vue';
