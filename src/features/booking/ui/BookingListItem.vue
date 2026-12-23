<template>
  <div class="booked-card">
    <!-- INLINE-РЕДАКТИРОВАНИЕ -->
    <form
      v-if="isEditing && state.editingItem"
      class="booked-card__edit-form"
      @submit.prevent="store.submitInlineEdit()"
    >
      <UiAlert
        v-if="state.editingItem.errorMessage"
        :variant="state.editingItem.isConflictError ? 'warning' : 'error'"
      >
        {{ state.editingItem.errorMessage }}
      </UiAlert>

      <div class="booked-card__edit-grid">
        <UiInput
          type="date"
          label="Дата"
          required
          :model-value="state.editingItem.values.date"
          :disabled="state.editingItem.isSubmitting"
          @update:model-value="store.updateEditField('date', $event)"
        />
        <UiInput
          type="time"
          label="Начало"
          required
          :model-value="state.editingItem.values.start"
          :disabled="state.editingItem.isSubmitting"
          @update:model-value="store.updateEditField('start', $event)"
        />
        <UiInput
          type="time"
          label="Окончание"
          required
          :model-value="state.editingItem.values.end"
          :disabled="state.editingItem.isSubmitting"
          @update:model-value="store.updateEditField('end', $event)"
        />
      </div>

      <UiInput
        type="text"
        label="Название (необязательно)"
        placeholder="Без названия"
        :model-value="state.editingItem.values.title"
        :disabled="state.editingItem.isSubmitting"
        @update:model-value="store.updateEditField('title', $event)"
      />

      <div class="booked-card__edit-actions">
        <UiButton
          type="submit"
          size="sm"
          variant="primary"
          :loading="state.editingItem.isSubmitting"
        >
          Сохранить
        </UiButton>
        <UiButton
          type="button"
          size="sm"
          variant="ghost"
          :disabled="state.editingItem.isSubmitting"
          @click="store.cancelInlineEdit()"
        >
          Отмена
        </UiButton>
      </div>
    </form>

    <!-- РЕЖИМ ПРОСМОТРА (как на скриншоте) -->
    <div
      v-else
      class="booked-card__view"
    >
      <div class="booked-card__info">
        <span class="booked-card__title">{{ booking.title || 'Без названия' }}</span>
        <span class="booked-card__time">{{ timeRangeLabel }}</span>
      </div>

      <div class="booked-card__icons">
        <button
          type="button"
          class="icon-btn"
          title="Редактировать"
          aria-label="Редактировать бронь"
          @click="store.startInlineEdit(booking)"
        >
          ✏️
        </button>
        <button
          type="button"
          class="icon-btn icon-btn--danger"
          title="Удалить"
          aria-label="Удалить бронь"
          @click="handleDelete"
        >
          🗑️
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { UiAlert, UiButton, UiInput } from '~/shared/ui';
import type { Booking } from '../domain/booking.models';
import { useBookingContext, useBookingState } from './booking.context';

const props = defineProps<{
  booking: Booking;
}>();

const { store, dt } = useBookingContext();
const state = useBookingState(store);

const isEditing = computed(() => state.value.editingItem?.bookingId === props.booking.id);

const timeRangeLabel = computed(() => {
  const start = dt.toTimeString(props.booking.slot.start);
  const end = dt.toTimeString(props.booking.slot.end);
  return `${start} – ${end}`;
});

function handleDelete() {
  const name = props.booking.title ? `«${props.booking.title}»` : timeRangeLabel.value;
  if (window.confirm(`Удалить бронирование ${name}?`)) {
    void store.deleteBooking(props.booking.id);
  }
}
</script>

<style scoped>
.booked-card {
  background: #f1f5f9;
  border-left: 3px solid #64748b;
  border-radius: 8px;
  padding: 12px 16px;
}
.booked-card__view {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.booked-card__info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.booked-card__title {
  font-weight: 600;
  font-size: 14.5px;
  color: #1e293b;
}
.booked-card__time {
  font-size: 13px;
  color: #64748b;
}
.booked-card__icons {
  display: flex;
  align-items: center;
  gap: 6px;
}
.icon-btn {
  background: transparent;
  border: none;
  border-radius: 6px;
  padding: 6px;
  cursor: pointer;
  font-size: 14px;
  opacity: 0.75;
  transition:
    background-color 0.15s,
    opacity 0.15s;
}
.icon-btn:hover {
  background: #e2e8f0;
  opacity: 1;
}
.icon-btn--danger:hover {
  background: #fee2e2;
}
.booked-card__edit-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #ffffff;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
}
.booked-card__edit-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr;
  gap: 10px;
}
.booked-card__edit-actions {
  display: flex;
  gap: 8px;
}
</style>
