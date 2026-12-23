import type { IDateTimeService } from '~/shared/lib/datetime';
import {
  CreateBookingUseCase,
  DeleteBookingUseCase,
  GetBookingsByDateUseCase,
  UpdateBookingUseCase,
} from './application/booking.use-cases';
import { ScheduleTimelineBuilder } from './domain/booking.timeline.ts';
import type { BookingConstraints } from './domain/booking.models';
import type { IBookingRepository } from './domain/booking.ports';
import {
  CompositeBookingRule,
  DurationRule,
  NoOverlapRule,
  NotInPastRule,
  WorkingHoursRule,
} from './domain/booking.rules';

export interface BookingModule {
  readonly createBooking: CreateBookingUseCase;
  readonly updateBooking: UpdateBookingUseCase;
  readonly deleteBooking: DeleteBookingUseCase;
  readonly getBookingsByDate: GetBookingsByDateUseCase;
  readonly timelineBuilder: ScheduleTimelineBuilder;
}

export function createBookingModule(deps: {
  repository: IBookingRepository;
  dateTime: IDateTimeService;
  constraints: BookingConstraints;
}): BookingModule {
  const validator = new CompositeBookingRule([
    new DurationRule(deps.constraints, deps.dateTime),
    new WorkingHoursRule(deps.constraints, deps.dateTime),
    new NotInPastRule(deps.dateTime, deps.dateTime),
    new NoOverlapRule(deps.repository, deps.dateTime),
  ]);

  return {
    createBooking: new CreateBookingUseCase(deps.repository, validator),
    updateBooking: new UpdateBookingUseCase(deps.repository, validator),
    deleteBooking: new DeleteBookingUseCase(deps.repository),
    getBookingsByDate: new GetBookingsByDateUseCase(deps.repository),
    timelineBuilder: new ScheduleTimelineBuilder(deps.constraints, deps.dateTime),
  };
}
