import '~/assets/main.css';

import { createApp } from 'vue';
import App from './app/App.vue';

async function bootstrap(): Promise<void> {
  // В preview режим сервера выбирается уже после сборки клиентского кода.
  const response = await fetch(import.meta.env.BASE_URL + 'booking-api.json', {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('Не удалось загрузить настройки API');
  }
  const config: unknown = await response.json();
  if (!config || typeof config !== 'object' || !('mode' in config)) {
    throw new Error('Некорректные настройки API');
  }

  if (config.mode === 'browser') {
    const { startMockApi } = await import('./app/mock-api');
    await startMockApi();
  } else if (config.mode !== 'memory' && config.mode !== 'sqlite') {
    throw new Error('Неизвестный режим API');
  }

  createApp(App).mount('#app');
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  const root = document.querySelector('#app');
  if (root) {
    root.textContent =
      'Не удалось запустить приложение. Проверьте доступ к хранилищу браузера и обновите страницу.';
  }
});
