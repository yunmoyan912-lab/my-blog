import { BlogHttpClient, createPublicApi } from '@myblog/api-client';

/**
 * 服务端组件（SSR / RSC）专用 API：直连本机后端或容器内网地址，零额外代理跳数。
 */
export function getServerPublicApi() {
  const baseUrl = process.env.INTERNAL_API_BASE_URL || 'http://127.0.0.1:8080/api/v1';
  const client = new BlogHttpClient({ baseUrl });
  return createPublicApi(client);
}

/**
 * 浏览器客户端组件专用 API：走同源 /api/v1（由 Next.js rewrites 转发至 Spring Boot 后端）。
 */
const browserClient = new BlogHttpClient({
  baseUrl: '/api/v1'
});

export const browserPublicApi = createPublicApi(browserClient);
