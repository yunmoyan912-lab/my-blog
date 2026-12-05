import {
  BlogHttpClient,
  createAdminApi,
  type AuthTokenVO,
  type LoginUser,
  type TokenStorage
} from '@myblog/api-client';

const KEYS = {
  access: 'myblog_admin_access',
  refresh: 'myblog_admin_refresh',
  user: 'myblog_admin_user'
};

export const tokenStorage: TokenStorage & { getUser(): LoginUser | null } = {
  getAccessToken() {
    return localStorage.getItem(KEYS.access);
  },
  getRefreshToken() {
    return localStorage.getItem(KEYS.refresh);
  },
  getUser() {
    try {
      const raw = localStorage.getItem(KEYS.user);
      return raw ? (JSON.parse(raw) as LoginUser) : null;
    } catch {
      return null;
    }
  },
  setTokens(tokens: AuthTokenVO) {
    localStorage.setItem(KEYS.access, tokens.accessToken);
    localStorage.setItem(KEYS.refresh, tokens.refreshToken);
    localStorage.setItem(KEYS.user, JSON.stringify(tokens.user));
  },
  clear() {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
    localStorage.removeItem(KEYS.user);
  },
  onAuthExpired() {
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
  }
};

const client = new BlogHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  tokenStorage
});

export const adminApi = createAdminApi(client);
