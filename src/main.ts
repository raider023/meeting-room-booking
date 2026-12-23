import '~/assets/main.css';

import { createApp } from 'vue';
import App from './app/App.vue';
import { initApi } from './app/api';

async function bootstrap(): Promise<void> {
  await initApi();
  createApp(App).mount('#app');
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  const root = document.querySelector('#app');
  if (root) {
    root.textContent = 'Не удалось запустить приложение. Подробности в консоли браузера.';
  }
});
