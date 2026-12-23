import type { IDateTimeOperations } from '../../../shared/lib/datetime';
import { DomainError } from '../../../shared/lib/errors';
import type { BookingModule } from '../booking.module';
import { BookingConflictError } from '../domain/booking.errors';
import type { Booking, BookingDraft } from '../domain/booking.models';
import type {
  BookingFormValues,
  BookingStoreState,
  StateListener,
} from './booking.store.contracts';

export class BookingStore {
  private state: BookingStoreState;
  private readonly listeners = new Set<StateListener>();
  private latestLoadRequestId = 0;

  constructor(
    private readonly bookingModule: BookingModule,
    private readonly dt: IDateTimeOperations,
    initialDate: string,
  ) {
    this.state = {
      selectedDate: initialDate,
      bookings: [],
      isLoadingList: false,
      listError: null,
      createForm: {
        values: { date: initialDate, start: '10:00', end: '11:00', title: '' },
        isSubmitting: false,
        errorMessage: null,
        isConflictError: false,
      },
      editingItem: null,
    };
  }

  getState = (): BookingStoreState => this.state;

  subscribe = (listener: StateListener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private setState(updater: (prev: BookingStoreState) => BookingStoreState): void {
    this.state = updater(this.state);
    this.listeners.forEach((listener) => listener(this.state));
  }

  async selectDate(date: string): Promise<void> {
    this.setState((prev) => ({
      ...prev,
      selectedDate: date,
      isLoadingList: true,
      listError: null,
      editingItem: null,
      createForm: {
        ...prev.createForm,
        values: { ...prev.createForm.values, date },
        errorMessage: null,
        isConflictError: false,
      },
    }));

    await this.loadBookingsForDate(date);
  }

  async refreshCurrentDate(): Promise<void> {
    await this.loadBookingsForDate(this.state.selectedDate);
  }

  private async loadBookingsForDate(date: string): Promise<void> {
    const requestId = ++this.latestLoadRequestId;

    try {
      const datePoint = this.dt.fromDateAndTime(date, '00:00');
      const bookings = await this.bookingModule.getBookingsByDate.execute(datePoint);

      if (requestId !== this.latestLoadRequestId) {
        return;
      }

      this.setState((prev) => ({ ...prev, bookings, isLoadingList: false, listError: null }));
    } catch (error) {
      if (requestId !== this.latestLoadRequestId) {
        return;
      }

      this.setState((prev) => ({
        ...prev,
        isLoadingList: false,
        listError: error instanceof Error ? error.message : 'Не удалось загрузить расписание',
      }));
    }
  }

  prefillCreateSlot(start: string, end: string): void {
    this.setState((prev) => ({
      ...prev,
      createForm: {
        ...prev.createForm,
        values: {
          ...prev.createForm.values,
          date: prev.selectedDate,
          start,
          end,
        },
        errorMessage: null,
        isConflictError: false,
      },
    }));
  }

  updateCreateField<K extends keyof BookingFormValues>(
    field: K,
    value: BookingFormValues[K],
  ): void {
    if (field === 'date' && value) {
      void this.selectDate(value);
      return;
    }

    this.setState((prev) => ({
      ...prev,
      createForm: {
        ...prev.createForm,
        values: { ...prev.createForm.values, [field]: value },
        errorMessage: null,
        isConflictError: false,
      },
    }));
  }

  async submitCreate(): Promise<void> {
    const { createForm } = this.state;
    if (createForm.isSubmitting) {
      return;
    }

    this.setState((prev) => ({
      ...prev,
      createForm: {
        ...prev.createForm,
        isSubmitting: true,
        errorMessage: null,
        isConflictError: false,
      },
    }));

    try {
      const draft = this.toDraft(createForm.values);
      await this.bookingModule.createBooking.execute(draft);

      const createdDate = createForm.values.date;
      this.setState((prev) => ({
        ...prev,
        selectedDate: createdDate,
        createForm: {
          values: { ...prev.createForm.values, title: '' },
          isSubmitting: false,
          errorMessage: null,
          isConflictError: false,
        },
      }));

      await this.loadBookingsForDate(createdDate);
    } catch (error) {
      const { message, isConflict } = this.normalizeError(error, 'Ошибка при создании брони');

      this.setState((prev) => ({
        ...prev,
        createForm: {
          ...prev.createForm,
          isSubmitting: false,
          errorMessage: message,
          isConflictError: isConflict,
        },
      }));

      if (isConflict) {
        await this.loadBookingsForDate(createForm.values.date);
      }
    }
  }

  startInlineEdit(booking: Booking): void {
    this.setState((prev) => ({
      ...prev,
      editingItem: {
        bookingId: booking.id,
        values: {
          date: this.dt.toDateString(booking.slot.start),
          start: this.dt.toTimeString(booking.slot.start),
          end: this.dt.toTimeString(booking.slot.end),
          title: booking.title ?? '',
        },
        isSubmitting: false,
        errorMessage: null,
        isConflictError: false,
      },
    }));
  }

  cancelInlineEdit(): void {
    this.setState((prev) => ({ ...prev, editingItem: null }));
  }

  updateEditField<K extends keyof BookingFormValues>(field: K, value: BookingFormValues[K]): void {
    this.setState((prev) => {
      if (!prev.editingItem) {
        return prev;
      }
      return {
        ...prev,
        editingItem: {
          ...prev.editingItem,
          values: { ...prev.editingItem.values, [field]: value },
          errorMessage: null,
          isConflictError: false,
        },
      };
    });
  }

  async submitInlineEdit(): Promise<void> {
    const { editingItem } = this.state;
    if (!editingItem || editingItem.isSubmitting) {
      return;
    }

    this.setState((prev) => ({
      ...prev,
      editingItem: prev.editingItem
        ? { ...prev.editingItem, isSubmitting: true, errorMessage: null, isConflictError: false }
        : null,
    }));

    try {
      const draft = this.toDraft(editingItem.values);
      await this.bookingModule.updateBooking.execute({
        id: editingItem.bookingId,
        ...draft,
      });

      const targetDate = editingItem.values.date;
      this.setState((prev) => ({
        ...prev,
        selectedDate: targetDate,
        editingItem: null,
      }));

      await this.loadBookingsForDate(targetDate);
    } catch (error) {
      const { message, isConflict } = this.normalizeError(error, 'Ошибка при обновлении брони');

      this.setState((prev) => ({
        ...prev,
        editingItem: prev.editingItem
          ? {
              ...prev.editingItem,
              isSubmitting: false,
              errorMessage: message,
              isConflictError: isConflict,
            }
          : null,
      }));

      if (isConflict) {
        await this.loadBookingsForDate(editingItem.values.date);
      }
    }
  }

  async deleteBooking(id: string): Promise<void> {
    try {
      await this.bookingModule.deleteBooking.execute(id);
      if (this.state.editingItem?.bookingId === id) {
        this.cancelInlineEdit();
      }
      await this.refreshCurrentDate();
    } catch (error) {
      this.setState((prev) => ({
        ...prev,
        listError: error instanceof Error ? error.message : 'Ошибка при удалении брони',
      }));
    }
  }

  private toDraft(values: BookingFormValues): BookingDraft {
    return {
      slot: {
        start: this.dt.fromDateAndTime(values.date, values.start),
        end: this.dt.fromDateAndTime(values.date, values.end),
      },
      title: values.title.trim() || undefined,
    };
  }

  private normalizeError(
    error: unknown,
    fallback: string,
  ): { message: string; isConflict: boolean } {
    return {
      isConflict: error instanceof BookingConflictError,
      message: error instanceof DomainError ? error.message : fallback,
    };
  }
}
