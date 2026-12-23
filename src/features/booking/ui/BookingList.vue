<template>
  <section class="schedule-card">
    <header class="schedule-card__top">
      <h1 class="schedule-card__title">Расписание</h1>

      <div class="month-pill">
        <span aria-hidden="true">📅</span>
        <span>{{ monthYearLabel }}</span>
      </div>
    </header>

    <div class="week-strip">
      <button
        type="button"
        class="week-strip__nav"
        aria-label="Предыдущая неделя"
        @click="shiftWeek(-7)"
      >
        ‹
      </button>

      <div class="week-strip__days">
        <button
          v-for="day in weekDays"
          :key="day.date"
          type="button"
          :class="[
            'day-pill',
            {
              'day-pill--active': day.date === state.selectedDate,
              'day-pill--today': day.date === todayStr && day.date !== state.selectedDate,
            },
          ]"
          @click="store.selectDate(day.date)"
        >
          <span class="day-pill__weekday">{{ day.weekdayShort }}</span>
          <span class="day-pill__number">{{ day.dayNumber }}</span>
        </button>
      </div>

      <button
        type="button"
        class="week-strip__nav"
        aria-label="Следующая неделя"
        @click="shiftWeek(7)"
      >
        ›
      </button>
    </div>

    <div class="schedule-card__day-bar">
      <h2 class="schedule-card__day-title">{{ fullDayTitle }}</h2>
      <button
        v-if="!isTodaySelected"
        type="button"
        class="today-link"
        @click="goToToday"
      >
        Сегодня
      </button>
    </div>

    <UiAlert
      v-if="state.listError"
      variant="error"
    >
      {{ state.listError }}
    </UiAlert>

    <div
      v-if="state.isLoadingList"
      class="schedule-card__loading"
    >
      Загрузка расписания...
    </div>

    <div
      v-else
      class="timeline"
    >
      <div
        v-for="item in timelineItems"
        :key="item.type === 'booked' ? item.booking.id : `free-${item.startLabel}`"
        class="timeline__row"
      >
        <div class="timeline__time">{{ item.startLabel }}</div>

        <div
          v-if="item.type === 'free'"
          class="free-slot"
          @click="handleQuickBook(item.startLabel, item.endLabel)"
        >
          <span class="free-slot__text"> <strong>Свободно</strong> до {{ item.endLabel }} </span>
          <button
            type="button"
            class="free-slot__add-btn"
            title="Забронировать это окно"
          >
            +
          </button>
        </div>

        <BookingListItem
          v-else
          :booking="item.booking"
          class="timeline__booked-card"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { UiAlert } from '~/shared/ui';
import type { BookingConstraints } from '../domain/booking.models';
import { ScheduleTimelineBuilder } from '../domain/booking.timeline';
import { useBookingContext, useBookingState } from './booking.context';
import BookingListItem from './BookingListItem.vue';

const props = defineProps<{
  constraints: BookingConstraints;
}>();

const { store, dt } = useBookingContext();
const state = useBookingState(store);

const timelineBuilder = computed(() => new ScheduleTimelineBuilder(props.constraints, dt));

const weekDays = computed(() => dt.getWeekDays(state.value.selectedDate));
const monthYearLabel = computed(() => dt.formatMonthYear(state.value.selectedDate));
const fullDayTitle = computed(() => dt.formatFullDayTitle(state.value.selectedDate));

const todayStr = computed(() => dt.toDateString(dt.now()));
const isTodaySelected = computed(() => state.value.selectedDate === todayStr.value);

const timelineItems = computed(() =>
  timelineBuilder.value.build(state.value.selectedDate, state.value.bookings),
);

onMounted(() => {
  void store.refreshCurrentDate();
});

function shiftWeek(days: number) {
  const nextDate = dt.addDays(state.value.selectedDate, days);
  void store.selectDate(nextDate);
}

function goToToday() {
  void store.selectDate(todayStr.value);
}

function handleQuickBook(startLabel: string, endLabel: string) {
  const startPoint = dt.fromDateAndTime(state.value.selectedDate, startLabel);
  const endPoint = dt.fromDateAndTime(state.value.selectedDate, endLabel);
  const diff = dt.diffInMinutes(startPoint, endPoint);

  if (diff > props.constraints.maxDurationMinutes) {
    const cappedEnd = dt.addMinutes(startPoint, props.constraints.maxDurationMinutes);
    store.prefillCreateSlot(startLabel, dt.toTimeString(cappedEnd));
  } else {
    store.prefillCreateSlot(startLabel, endLabel);
  }
}
</script>

<style scoped>
.schedule-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.schedule-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.schedule-card__title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
}
.month-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 500;
  color: #334155;
  background: #fff;
}
.week-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f1f5f9;
}
.week-strip__nav {
  background: transparent;
  border: none;
  font-size: 20px;
  color: #64748b;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 8px;
}
.week-strip__nav:hover {
  background: #f1f5f9;
  color: #0f172a;
}
.week-strip__days {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
}
.day-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 6px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: #f8fafc;
  cursor: pointer;
  transition: all 0.15s;
}
.day-pill:hover:not(.day-pill--active) {
  background: #f1f5f9;
}
.day-pill__weekday {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}
.day-pill__number {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}
.day-pill--today {
  border-color: #1e3a34;
}
.day-pill--active {
  background: #1e3a34;
}
.day-pill--active .day-pill__weekday,
.day-pill--active .day-pill__number {
  color: #ffffff;
}
.schedule-card__day-bar {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 20px 0 16px;
}
.schedule-card__day-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
}
.today-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 13.5px;
  color: #475569;
  text-decoration: underline;
  cursor: pointer;
}
.today-link:hover {
  color: #0f172a;
}
.schedule-card__loading {
  padding: 32px;
  text-align: center;
  color: #64748b;
}
.timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.timeline__row {
  display: grid;
  grid-template-columns: 54px 1fr;
  align-items: stretch;
  gap: 12px;
}
.timeline__time {
  font-size: 13px;
  font-weight: 500;
  color: #64748b;
  padding-top: 10px;
}
.timeline__booked-card {
  list-style: none;
}
.free-slot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  background: #ffffff;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background-color 0.15s;
}
.free-slot:hover {
  border-color: #94a3b8;
  background: #f8fafc;
}
.free-slot__text {
  font-size: 13.5px;
  color: #64748b;
}
.free-slot__text strong {
  font-weight: 600;
  color: #334155;
}
.free-slot__add-btn {
  background: transparent;
  border: none;
  font-size: 18px;
  color: #64748b;
  cursor: pointer;
  line-height: 1;
  padding: 2px 6px;
}
</style>
