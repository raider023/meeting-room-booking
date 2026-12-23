const mockFlag = import.meta.env.VITE_USE_MOCKS ?? 'true';
const useMocks = mockFlag === 'true';
const defaultApiUrl = '/api';
const apiUrl = useMocks ? defaultApiUrl : import.meta.env.VITE_API_URL?.trim() || defaultApiUrl;
export const apiBaseUrl = apiUrl.replace(/\/+$/, '');

function isValidApiUrl(value: string): boolean {
  if (!/^(?:\/(?!\/)|https?:\/\/)/i.test(value) || /[?#\\]/.test(value)) {
    return false;
  }
  try {
    const url = new URL(value, window.location.origin);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function initApi(): Promise<void> {
  if (useMocks) {
    const { startMockApi } = await import('./mock-api');
    await startMockApi(apiBaseUrl);
    return;
  }

  if (mockFlag !== 'false') {
    throw new Error('VITE_USE_MOCKS должен иметь значение true или false.');
  }

  if (!isValidApiUrl(apiUrl)) {
    throw new Error(
      'Укажите в VITE_API_URL путь от корня или HTTP(S)-адрес без параметров и учётных данных.',
    );
  }
}
