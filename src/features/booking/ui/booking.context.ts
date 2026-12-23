import type { DeepReadonly, InjectionKey, ShallowRef } from 'vue';
import { inject, onScopeDispose, provide, readonly, shallowRef } from 'vue';
import type { IDateTimeService } from '../../../shared/lib/datetime';
import type { BookingStore } from './booking.store';
import type { BookingStoreState } from './booking.store.contracts';

export interface BookingContext {
  readonly store: BookingStore;
  readonly dt: IDateTimeService;
}

const BOOKING_CONTEXT_KEY: InjectionKey<BookingContext> = Symbol('BookingContext');

export function provideBookingContext(context: BookingContext): void {
  provide(BOOKING_CONTEXT_KEY, context);
}

export function useBookingContext(): BookingContext {
  const ctx = inject(BOOKING_CONTEXT_KEY);
  if (!ctx) {
    throw new Error(
      'useBookingContext должен использоваться внутри дерева с provideBookingContext',
    );
  }
  return ctx;
}

export function useBookingState(store: BookingStore): ShallowRef<DeepReadonly<BookingStoreState>> {
  const state = shallowRef<BookingStoreState>(store.getState());

  const unsubscribe = store.subscribe((next) => {
    state.value = next;
  });

  onScopeDispose(() => unsubscribe());

  return readonly(state);
}
