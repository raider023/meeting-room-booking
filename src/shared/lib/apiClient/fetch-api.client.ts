import type { IApiClient } from './api-client.contracts';
import { ApiError } from './api-client.contracts';

export class FetchApiClient implements IApiClient {
  constructor(private readonly baseUrl: string) {}

  async get<T>(url: string, params?: Record<string, string>): Promise<T> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    return this.request<T>(`${this.baseUrl}${url}${query}`, { method: 'GET' });
  }

  async post<TResponse, TBody>(url: string, body: TBody): Promise<TResponse> {
    return this.request<TResponse>(`${this.baseUrl}${url}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async patch<TResponse, TBody>(url: string, body: TBody): Promise<TResponse> {
    return this.request<TResponse>(`${this.baseUrl}${url}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async delete(url: string): Promise<void> {
    await this.request<void>(`${this.baseUrl}${url}`, { method: 'DELETE' });
  }

  private async request<T>(fullUrl: string, init: RequestInit): Promise<T> {
    const response = await fetch(fullUrl, init);

    if (!response.ok) {
      throw new ApiError(response.status, `API Error ${response.status}: ${response.statusText}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }
}
