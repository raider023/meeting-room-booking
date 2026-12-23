<template>
  <label class="ui-field">
    <span
      v-if="label"
      class="ui-field__label"
      >{{ label }}</span
    >
    <input
      v-model="model"
      :type="type"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      class="ui-field__input"
    />
  </label>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string;
    type?: 'text' | 'date' | 'time';
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
  }>(),
  {
    label: '',
    type: 'text',
    placeholder: '',
    disabled: false,
    required: false,
  },
);

const model = defineModel<string>({ required: true });
</script>

<style scoped>
.ui-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}
.ui-field__label {
  font-size: 13px;
  font-weight: 500;
  color: #334155;
}
.ui-field__input {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 14px;
  color: #0f172a;
  background: #fff;
}
.ui-field__input:focus {
  outline: 2px solid #93c5fd;
  border-color: #2563eb;
}
.ui-field__input:disabled {
  background: #f8fafc;
  color: #94a3b8;
}
</style>
