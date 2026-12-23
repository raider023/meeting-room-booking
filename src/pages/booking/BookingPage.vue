<template>
  <main class="booking-page">
    <div class="booking-page__container">
      <div class="booking-page__main">
        <BookingList :constraints="constraints" />
      </div>

      <div class="booking-page__sidebar">
        <BookingCreateSidebar />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import {
  type BookingConstraints,
  BookingCreateSidebar,
  BookingList,
  BookingStore,
  provideBookingContext,
} from '~/features/booking';
import type { IDateTimeService } from '~/shared/lib/datetime';

const props = defineProps<{
  store: BookingStore;
  dt: IDateTimeService;
  constraints: BookingConstraints;
}>();

provideBookingContext({ store: props.store, dt: props.dt });
</script>

<style scoped>
.booking-page {
  min-height: 100vh;
  background: #f8fafc;
  padding: 32px 20px;
  font-family: system-ui, -apple-system, sans-serif;
}
.booking-page__container {
  max-width: 1080px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 24px;
  align-items: start;
}
@media (max-width: 820px) {
  .booking-page__container {
    grid-template-columns: 1fr;
  }
}
</style>
