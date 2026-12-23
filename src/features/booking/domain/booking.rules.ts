import type { IClock, IDateTimeOperations } from '~/shared/lib/datetime';
import { BookingConflictError, InvalidSlotError, PastTimeBookingError } from './booking.errors.ts';
import type { BookingConstraints, TimeSlot } from './booking.models';
import type { IBookingReader, IBookingRule, ValidationContext } from './booking.ports';

export class WorkingHoursRule implements IBookingRule {
  constructor(
    private readonly constraints: BookingConstraints,
    private readonly dt: IDateTimeOperations,
  ) {}

  validate({ slot }: ValidationContext): void {
    if (!this.dt.isSameDay(slot.start, slot.end)) {
      throw new InvalidSlotError('Бронирование должно начинаться и заканчиваться в один день');
    }

    const workStart = this.dt.setTimeOfDay(slot.start, this.constraints.workDayStart);
    const workEnd = this.dt.setTimeOfDay(slot.start, this.constraints.workDayEnd);

    if (this.dt.isBefore(slot.start, workStart) || this.dt.isBefore(workEnd, slot.end)) {
      throw new InvalidSlotError('Выбранное время выходит за пределы рабочего дня');
    }
  }
}

export class DurationRule implements IBookingRule {
  constructor(
    private readonly constraints: BookingConstraints,
    private readonly dt: IDateTimeOperations,
  ) {}

  validate({ slot }: ValidationContext): void {
    if (this.dt.isSameOrBefore(slot.end, slot.start)) {
      throw new InvalidSlotError('Время начала должно быть строго меньше времени окончания');
    }

    const minutes = this.dt.diffInMinutes(slot.start, slot.end);

    if (minutes < this.constraints.minDurationMinutes) {
      throw new InvalidSlotError(
        `Минимальная длительность бронирования — ${this.constraints.minDurationMinutes} минут`,
      );
    }

    if (minutes > this.constraints.maxDurationMinutes) {
      throw new InvalidSlotError(
        `Максимальная длительность бронирования — ${this.constraints.maxDurationMinutes} минут`,
      );
    }
  }
}

export class NotInPastRule implements IBookingRule {
  constructor(
    private readonly clock: IClock,
    private readonly dt: IDateTimeOperations,
  ) {}

  validate({ slot }: ValidationContext): void {
    if (this.dt.isSameOrBefore(slot.start, this.clock.now())) {
      throw new PastTimeBookingError('Нельзя бронировать прошедшее время');
    }
  }
}

export class NoOverlapRule implements IBookingRule {
  constructor(
    private readonly reader: IBookingReader,
    private readonly dt: IDateTimeOperations,
  ) {}

  async validate({ slot, excludeBookingId }: ValidationContext): Promise<void> {
    const existingBookings = await this.reader.findByDate(slot.start);

    const hasConflict = existingBookings.some(
      (booking) => booking.id !== excludeBookingId && this.isOverlapping(slot, booking.slot),
    );

    if (hasConflict) {
      throw new BookingConflictError('Выбранное время пересекается с другой бронью');
    }
  }

  private isOverlapping(a: TimeSlot, b: TimeSlot): boolean {
    return this.dt.isBefore(a.start, b.end) && this.dt.isBefore(b.start, a.end);
  }
}

export class CompositeBookingRule implements IBookingRule {
  constructor(private readonly rules: readonly IBookingRule[]) {}

  validate(context: ValidationContext): Promise<void> {
    return this.rules.reduce(
      (chain, rule) => chain.then(() => rule.validate(context)),
      Promise.resolve(),
    );
  }
}
