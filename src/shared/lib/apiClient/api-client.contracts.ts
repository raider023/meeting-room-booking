export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface IApiClient {
  get<T>(url: string, params?: Record<string, string>): Promise<T>;
  post<TResponse, TBody>(url: string, body: TBody): Promise<TResponse>;
  patch<TResponse, TBody>(url: string, body: TBody): Promise<TResponse>;
  delete(url: string): Promise<void>;
}
