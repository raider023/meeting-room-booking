<template>
  <aside class="create-sidebar">
    <div class="create-sidebar__header">
      <h2 class="create-sidebar__title">Новое бронирование</h2>
      <span class="create-sidebar__subtitle">{{ formattedSelectedDate }}</span>
    </div>

    <form
      class="create-sidebar__form"
      @submit.prevent="store.submitCreate()"
    >
      <UiAlert
        v-if="state.createForm.errorMessage"
        :variant="state.createForm.isConflictError ? 'warning' : 'error'"
      >
        {{ state.createForm.errorMessage }}
      </UiAlert>

      <UiInput
        type="date"
        label="Дата"
        required
        :model-value="state.createForm.values.date"
        :disabled="state.createForm.isSubmitting"
        @update:model-value="(val) => val && store.selectDate(val)"
      />

      <div class="create-sidebar__time-block">
        <div class="create-sidebar__time-row">
          <UiInput
            type="time"
            label="Начало"
            required
            :model-value="state.createForm.values.start"
            :disabled="state.createForm.isSubmitting"
            @update:model-value="store.updateCreateField('start', $event)"
          />
          <UiInput
            type="time"
            label="Окончание"
            required
            :model-value="state.createForm.values.end"
            :disabled="state.createForm.isSubmitting"
            @update:model-value="store.updateCreateField('end', $event)"
          />
        </div>

        <!-- Подсветка длительности выбранного интервала -->
        <div
          v-if="durationLabel"
          class="duration-badge"
        >
          <span class="duration-badge__dot" />
          Выбранный интервал: <strong>{{ durationLabel }}</strong>
        </div>
      </div>

      <UiInput
        type="text"
        label="Название встречи (необязательно)"
        placeholder="Например: Планирование команды"
        :model-value="state.createForm.values.title"
        :disabled="state.createForm.isSubmitting"
        @update:model-value="store.updateCreateField('title', $event)"
      />

      <UiButton
        type="submit"
        variant="primary"
        :loading="state.createForm.isSubmitting"
      >
        Забронировать
      </UiButton>
    </form>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { UiAlert, UiButton, UiInput } from '~/shared/ui';
import { useBookingContext, useBookingState } from './booking.context';

const { store, dt } = useBookingContext();
const state = useBookingState(store);

// Вычисление длительности выбранного диапазона (Пункт 3)
const durationLabel = computed(() => {
  const { date, start, end } = state.value.createForm.values;
  if (!date || !start || !end) {
    return null;
  }

  try {
    const startPoint = dt.fromDateAndTime(date, start);
    const endPoint = dt.fromDateAndTime(date, end);
    const diff = dt.diffInMinutes(startPoint, endPoint);

    if (diff <= 0) {
      return null;
    }

    const hours = Math.floor(diff / 60);
    const mins = diff % 60;

    if (hours === 0) {
      return `${mins} мин`;
    }
    if (mins === 0) {
      return `${hours} ч`;
    }
    return `${hours} ч ${mins} мин`;
  } catch {
    return null;
  }
});

const formattedSelectedDate = computed(() => {
  return dt.formatFullDayTitle(state.value.createForm.values.date);
});
</script>

<style scoped>
.create-sidebar {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  position: sticky;
  top: 24px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.create-sidebar__header {
  margin-bottom: 16px;
}
.create-sidebar__title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}
.create-sidebar__subtitle {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: #64748b;
}
.create-sidebar__form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.create-sidebar__time-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.create-sidebar__time-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.duration-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
  font-size: 12.5px;
}
.duration-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #16a34a;
}
</style>
