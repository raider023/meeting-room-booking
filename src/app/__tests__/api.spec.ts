import { afterEach, describe, expect, it, vi } from 'vitest';

const startMockApi = vi.hoisted(() => vi.fn<(apiBaseUrl: string) => Promise<void>>());
vi.mock('../mock-api', () => ({ startMockApi }));

describe('Подключение API', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    startMockApi.mockClear();
  });

  it.each([undefined, 'true'])('запускает MSW для /api при VITE_USE_MOCKS=%s', async (flag) => {
    vi.stubEnv('VITE_USE_MOCKS', flag);
    vi.stubEnv('VITE_API_URL', 'https://backend.example.test/v1');
    const { initApi, apiBaseUrl } = await import('../api');
    await initApi();

    expect(apiBaseUrl).toBe('/api');
    expect(startMockApi).toHaveBeenCalledWith(apiBaseUrl);
  });

  it.each([
    [undefined, '/api'],
    ['/v1/', '/v1'],
    ['https://backend.example.test/api/v2/', 'https://backend.example.test/api/v2'],
  ])('запрашивает расписание без MSW при VITE_API_URL=%s', async (url, expected) => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', url);
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json([]));
    vi.stubGlobal('fetch', fetchMock);
    const { initApi } = await import('../api');
    const { bookingStore } = await import('../init');
    await initApi();
    await bookingStore.refreshCurrentDate();

    expect(startMockApi).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      `${expected}/bookings?date=${bookingStore.getState().selectedDate}`,
      { method: 'GET' },
    );
    expect(bookingStore.getState().listError).toBeNull();
  });

  it('отклоняет неизвестное значение переключателя', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'off');
    const { initApi } = await import('../api');
    await expect(initApi()).rejects.toThrow('VITE_USE_MOCKS');
    expect(startMockApi).not.toHaveBeenCalled();
  });

  it.each([
    'api',
    '//example.test',
    'ftp://example.test',
    'https://',
    'https://user@example.test',
    '/api?key=1',
    '/api#v1',
  ])('отклоняет некорректный адрес %s', async (url) => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', url);
    const { initApi } = await import('../api');
    await expect(initApi()).rejects.toThrow('VITE_API_URL');
  });
});
