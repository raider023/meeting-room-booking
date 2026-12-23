import { type IClock, LuxonDateTimeService } from '~/shared/lib/datetime';
import {
  BookingConflictError,
  InvalidSlotError,
  PastTimeBookingError,
} from '../domain/booking.errors.ts';
import type { Booking, BookingConstraints, TimeSlot } from '../domain/booking.models.ts';
import type { IBookingReader } from '../domain/booking.ports.ts';
import {
  CompositeBookingRule,
  DurationRule,
  NoOverlapRule,
  NotInPastRule,
  WorkingHoursRule,
} from '../domain/booking.rules.ts';

describe('Booking Domain Rules', () => {
  const dt = new LuxonDateTimeService('UTC');

  const constraints: BookingConstraints = {
    workDayStart: { hours: 9, minutes: 30 },
    workDayEnd: { hours: 18, minutes: 30 },
    minDurationMinutes: 30,
    maxDurationMinutes: 120,
  };

  // Хелпер для быстрого создания TimeSlot из строк
  const makeSlot = (date: string, start: string, end: string): TimeSlot => ({
    start: dt.fromDateAndTime(date, start),
    end: dt.fromDateAndTime(date, end),
  });

  // Текущее время в тестах: 23 декабря 2026, 11:00
  const fixedClock: IClock = {
    now: () => dt.fromDateAndTime('2026-12-23', '11:00'),
  };

  describe('WorkingHoursRule (Правило 1)', () => {
    const rule = new WorkingHoursRule(constraints, dt);

    it('пропускает слот строго в пределах рабочего дня (включая границы)', () => {
      const slot = makeSlot('2026-12-23', '09:30', '11:30');
      expect(() => rule.validate({ slot })).not.toThrow();

      const endBoundarySlot = makeSlot('2026-12-23', '16:30', '18:30');
      expect(() => rule.validate({ slot: endBoundarySlot })).not.toThrow();
    });

    it('выбрасывает InvalidSlotError, если начало раньше рабочего дня', () => {
      const slot = makeSlot('2026-12-23', '09:00', '10:00');
      expect(() => rule.validate({ slot })).toThrow(InvalidSlotError);
    });

    it('выбрасывает InvalidSlotError, если окончание позже рабочего дня', () => {
      const slot = makeSlot('2026-12-23', '18:00', '19:00');
      expect(() => rule.validate({ slot })).toThrow(InvalidSlotError);
    });

    it('выбрасывает InvalidSlotError, если бронь переходит на следующий день', () => {
      const slot: TimeSlot = {
        start: dt.fromDateAndTime('2026-12-23', '18:00'),
        end: dt.fromDateAndTime('2026-12-24', '10:00'),
      };
      expect(() => rule.validate({ slot })).toThrow(InvalidSlotError);
    });
  });

  describe('DurationRule (Правила 2, 3, 4)', () => {
    const rule = new DurationRule(constraints, dt);

    it('выбрасывает InvalidSlotError, если start >= end (Правило 2)', () => {
      const equalSlot = makeSlot('2026-12-23', '12:00', '12:00');
      const reversedSlot = makeSlot('2026-12-23', '13:00', '12:00');

      expect(() => rule.validate({ slot: equalSlot })).toThrow(InvalidSlotError);
      expect(() => rule.validate({ slot: reversedSlot })).toThrow(InvalidSlotError);
    });

    it('выбрасывает InvalidSlotError при длительности меньше 30 минут (Правило 3)', () => {
      const shortSlot = makeSlot('2026-12-23', '12:00', '12:29');
      expect(() => rule.validate({ slot: shortSlot })).toThrow(InvalidSlotError);
    });

    it('пропускает граничную длительность 30 минут и 120 минут', () => {
      const minSlot = makeSlot('2026-12-23', '12:00', '12:30');
      const maxSlot = makeSlot('2026-12-23', '12:00', '14:00');

      expect(() => rule.validate({ slot: minSlot })).not.toThrow();
      expect(() => rule.validate({ slot: maxSlot })).not.toThrow();
    });

    it('выбрасывает InvalidSlotError при длительности больше 2 часов (Правило 4)', () => {
      const longSlot = makeSlot('2026-12-23', '12:00', '14:01');
      expect(() => rule.validate({ slot: longSlot })).toThrow(InvalidSlotError);
    });
  });

  describe('NotInPastRule (Правило 6)', () => {
    const rule = new NotInPastRule(fixedClock, dt);

    it('выбрасывает PastTimeBookingError для прошедшей даты', () => {
      const yesterdaySlot = makeSlot('2026-12-22', '14:00', '15:00');
      expect(() => rule.validate({ slot: yesterdaySlot })).toThrow(PastTimeBookingError);
    });

    it('выбрасывает PastTimeBookingError для прошедшего слота сегодня и текущего момента', () => {
      const pastTodaySlot = makeSlot('2026-12-23', '10:00', '11:00');
      const exactNowSlot = makeSlot('2026-12-23', '11:00', '12:00');

      expect(() => rule.validate({ slot: pastTodaySlot })).toThrow(PastTimeBookingError);
      expect(() => rule.validate({ slot: exactNowSlot })).toThrow(PastTimeBookingError);
    });

    it('пропускает будущий слот сегодня и в будущие даты', () => {
      const futureTodaySlot = makeSlot('2026-12-23', '11:30', '12:30');
      const tomorrowSlot = makeSlot('2026-12-24', '10:00', '11:00');

      expect(() => rule.validate({ slot: futureTodaySlot })).not.toThrow();
      expect(() => rule.validate({ slot: tomorrowSlot })).not.toThrow();
    });
  });

  describe('NoOverlapRule (Правила 5 и 7)', () => {
    const existingBooking: Booking = {
      id: 'booking-1',
      slot: makeSlot('2026-12-23', '12:00', '13:00'),
      title: 'Синк команды',
    };

    // Легковесный стаб IBookingReader
    const fakeReader: IBookingReader = {
      findByDate: () => Promise.resolve([existingBooking]),
    };

    const rule = new NoOverlapRule(fakeReader, dt);

    it('разрешает касание границ (стык в стык — Правило 5)', async () => {
      const beforeSlot = makeSlot('2026-12-23', '11:00', '12:00');
      const afterSlot = makeSlot('2026-12-23', '13:00', '14:00');

      await expect(rule.validate({ slot: beforeSlot })).resolves.toBeUndefined();
      await expect(rule.validate({ slot: afterSlot })).resolves.toBeUndefined();
    });

    it('выбрасывает BookingConflictError при частичном или полном пересечении', async () => {
      const partialOverlap = makeSlot('2026-12-23', '12:30', '13:30');
      const insideOverlap = makeSlot('2026-12-23', '12:15', '12:45');
      const enclosingOverlap = makeSlot('2026-12-23', '11:30', '13:30');

      await expect(rule.validate({ slot: partialOverlap })).rejects.toThrow(BookingConflictError);
      await expect(rule.validate({ slot: insideOverlap })).rejects.toThrow(BookingConflictError);
      await expect(rule.validate({ slot: enclosingOverlap })).rejects.toThrow(BookingConflictError);
    });

    it('игнорирует конфликт с самим собой при редактировании (Правило 7)', async () => {
      const shiftedSelfSlot = makeSlot('2026-12-23', '12:15', '13:15');

      await expect(
        rule.validate({ slot: shiftedSelfSlot, excludeBookingId: 'booking-1' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('CompositeBookingRule (Композиция)', () => {
    it('останавливается на первой же ошибке в цепочке', async () => {
      const emptyReader: IBookingReader = {
        findByDate: () => Promise.resolve([]),
      };

      const composite = new CompositeBookingRule([
        new DurationRule(constraints, dt),
        new WorkingHoursRule(constraints, dt),
        new NotInPastRule(fixedClock, dt),
        new NoOverlapRule(emptyReader, dt),
      ]);

      // Слот одновременно и короткий (15 мин), и в прошлом, и вне рабочих часов
      // Первым стоит DurationRule -> должна выброситься именно InvalidSlotError
      const invalidSlot = makeSlot('2026-12-22', '08:00', '08:15');
      await expect(composite.validate({ slot: invalidSlot })).rejects.toThrow(InvalidSlotError);
    });
  });
});
