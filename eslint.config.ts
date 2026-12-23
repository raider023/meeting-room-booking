import { globalIgnores } from 'eslint/config';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import pluginVue from 'eslint-plugin-vue';
import pluginVitest from '@vitest/eslint-plugin';
import pluginOxlint from 'eslint-plugin-oxlint';
import skipFormatting from 'eslint-config-prettier/flat';

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**', 'public/mockServiceWorker.js']),

  // Расширенные правила для структуры и шаблонов Vue 3
  ...pluginVue.configs['flat/recommended'],

  // Проверка TypeScript с глубоким анализом типов (ловит забытые await и ошибки с Promise)
  vueTsConfigs.recommendedTypeChecked,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*', 'src/**/*.{spec,test}.{ts,tsx}'],
    rules: {
      ...pluginVitest.configs.recommended.rules,
      '@typescript-eslint/unbound-method': 'off',
    },
  },

  // Дополнительные правила для Vue 3, которых пока нет в oxlint
  {
    name: 'app/vue-rules',
    files: ['**/*.vue'],
    rules: {
      'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
      'vue/define-macros-order': ['error', { order: ['defineProps', 'defineEmits'] }],
      'vue/component-name-in-template-casing': ['error', 'PascalCase'],
      'vue/no-unused-refs': 'warn',
      'vue/no-useless-v-bind': 'warn',
      'vue/multi-word-component-names': 'off',
    },
  },

  // Синхронизация с .oxlintrc.json (отключает дублирующие правила в ESLint)
  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  // Отключает правила форматирования ESLint в пользу oxfmt
  skipFormatting,
);
