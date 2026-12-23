<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="['ui-btn', `ui-btn--${variant}`, `ui-btn--${size}`]"
  >
    <span
      v-if="loading"
      class="ui-btn__spinner"
      >⏳</span
    >
    <slot />
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit' | 'reset';
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
    disabled?: boolean;
    loading?: boolean;
  }>(),
  {
    type: 'button',
    variant: 'primary',
    size: 'md',
    disabled: false,
    loading: false,
  },
);
</script>

<style scoped>
.ui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
  transition:
    background-color 0.15s,
    opacity 0.15s;
}
.ui-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.ui-btn--md {
  padding: 8px 14px;
  font-size: 14px;
}
.ui-btn--sm {
  padding: 5px 10px;
  font-size: 13px;
}
.ui-btn--primary {
  background: #2563eb;
  color: #fff;
}
.ui-btn--primary:hover:not(:disabled) {
  background: #1d4ed8;
}
.ui-btn--secondary {
  background: #f1f5f9;
  color: #0f172a;
  border-color: #cbd5e1;
}
.ui-btn--secondary:hover:not(:disabled) {
  background: #e2e8f0;
}
.ui-btn--danger {
  background: #fee2e2;
  color: #b91c1c;
}
.ui-btn--danger:hover:not(:disabled) {
  background: #fecaca;
}
.ui-btn--ghost {
  background: transparent;
  color: #475569;
}
.ui-btn--ghost:hover:not(:disabled) {
  background: #f1f5f9;
}
</style>
