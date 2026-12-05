import type { ApiResponse, AuthTokenVO } from './types';

export class ApiError extends Error {
  status: number;
  code: number;

  constructor(status: number, code: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface TokenStorage {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  setTokens(tokens: AuthTokenVO): void;
  clear(): void;
  onAuthExpired?: () => void;
}

export interface HttpClientOptions {
  baseUrl: string;
  tokenStorage?: TokenStorage;
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  /** Next.js App Router ISR/缓存选项透传 */
  next?: { revalidate?: number | false; tags?: string[] };
}

/**
 * 统一跨端 HTTP 客户端（兼容 Next.js 15 Server Components SSR 与浏览器端 React 19）。
 * 内置并发 401 单飞刷新队列（Single-Flight Refresh Queue）：多个接口同时 401 时只发一次 /auth/refresh。
 */
export class BlogHttpClient {
  private readonly baseUrl: string;
  private readonly tokenStorage?: TokenStorage;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.tokenStorage = options.tokenStorage;
  }

  private buildUrl(path: string, params?: RequestOptions['params']): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const raw = `${this.baseUrl}${cleanPath}`;
    if (!params) return raw;
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    }
    const q = qs.toString();
    return q ? `${raw}?${q}` : raw;
  }

  private async tryRefreshToken(): Promise<string | null> {
    if (!this.tokenStorage) return null;
    const refreshToken = this.tokenStorage.getRefreshToken();
    if (!refreshToken) return null;

    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const res = await fetch(this.buildUrl('/auth/refresh'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
          });
          if (!res.ok) {
            this.tokenStorage?.clear();
            this.tokenStorage?.onAuthExpired?.();
            return null;
          }
          const json = (await res.json()) as ApiResponse<AuthTokenVO>;
          if (json.code !== 200 || !json.data?.accessToken) {
            this.tokenStorage?.clear();
            this.tokenStorage?.onAuthExpired?.();
            return null;
          }
          this.tokenStorage?.setTokens(json.data);
          return json.data.accessToken;
        } catch {
          this.tokenStorage?.clear();
          this.tokenStorage?.onAuthExpired?.();
          return null;
        } finally {
          this.refreshPromise = null;
        }
      })();
    }
    return this.refreshPromise;
  }

  async request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
    const { params, skipAuth, headers: customHeaders, body, ...rest } = options;
    const headers = new Headers(customHeaders);
    if (body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (!skipAuth && this.tokenStorage) {
      const token = this.tokenStorage.getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const res = await fetch(this.buildUrl(path, params), {
      ...rest,
      headers,
      body
    } as RequestInit);

    // 收到 401 且尚未重试时，触发无感刷新队列
    if (res.status === 401 && !retried && !skipAuth && this.tokenStorage) {
      const newToken = await this.tryRefreshToken();
      if (newToken) {
        return this.request<T>(path, options, true);
      }
    }

    let payload: ApiResponse<T> | null = null;
    try {
      payload = (await res.json()) as ApiResponse<T>;
    } catch {
      throw new ApiError(res.status, res.status, res.statusText || '服务器响应格式异常');
    }

    if (!res.ok || payload.code >= 400) {
      throw new ApiError(res.status, payload.code ?? res.status, payload.message || '请求失败');
    }

    return payload.data;
  }

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(path: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: data === undefined ? undefined : JSON.stringify(data)
    });
  }

  put<T>(path: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PUT',
      body: data === undefined ? undefined : JSON.stringify(data)
    });
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}
