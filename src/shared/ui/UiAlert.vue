<template>
  <div
    role="alert"
    :class="['ui-alert', `ui-alert--${variant}`]"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'error' | 'warning' | 'info';
  }>(),
  {
    variant: 'error',
  },
);
</script>

<style scoped>
.ui-alert {
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.4;
  border: 1px solid transparent;
}
.ui-alert--error {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}
.ui-alert--warning {
  background: #fffbeb;
  color: #b45309;
  border-color: #fde68a;
}
.ui-alert--info {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}
</style>
