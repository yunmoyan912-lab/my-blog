import type { BlogHttpClient } from './client';
import type {
  ArticleDetailVO,
  ArticleSummaryVO,
  ArticleUpsertPayload,
  AuthTokenVO,
  BlogFriendLink,
  BlogMessage,
  BlogNotice,
  CategoryVO,
  CommentVO,
  DashboardVO,
  LoginUser,
  PageResult,
  TagVO
} from './types';

export function createAdminApi(client: BlogHttpClient) {
  return {
    // 认证
    login: (username: string, password: string) =>
      client.post<AuthTokenVO>('/auth/login', { username, password }, { skipAuth: true }),
    logout: (refreshToken: string | null) =>
      client.post<void>('/auth/logout', { refreshToken }),
    me: () => client.get<LoginUser>('/auth/me'),

    // 仪表盘
    getDashboard: () => client.get<DashboardVO>('/admin/dashboard'),

    // 文章管理
    listArticles: (params?: { page?: number; size?: number; status?: string; categoryId?: number; keyword?: string }) =>
      client.get<PageResult<ArticleSummaryVO>>('/admin/articles', { params }),
    getArticle: (id: number) => client.get<ArticleDetailVO>(`/admin/articles/${id}`),
    createArticle: (payload: ArticleUpsertPayload) => client.post<ArticleDetailVO>('/admin/articles', payload),
    updateArticle: (id: number, payload: ArticleUpsertPayload) =>
      client.put<ArticleDetailVO>(`/admin/articles/${id}`, payload),
    togglePin: (id: number) => client.put<void>(`/admin/articles/${id}/pin`),
    moveToTrash: (id: number) => client.put<void>(`/admin/articles/${id}/trash`),
    restoreFromTrash: (id: number) => client.put<void>(`/admin/articles/${id}/restore`),
    deletePermanently: (id: number) => client.delete<void>(`/admin/articles/${id}`),

    // 分类
    listCategories: () => client.get<CategoryVO[]>('/admin/categories'),
    createCategory: (payload: { name: string; slug?: string; description?: string; sortOrder?: number }) =>
      client.post<CategoryVO>('/admin/categories', payload),
    updateCategory: (id: number, payload: { name: string; slug?: string; description?: string; sortOrder?: number }) =>
      client.put<CategoryVO>(`/admin/categories/${id}`, payload),
    deleteCategory: (id: number) => client.delete<void>(`/admin/categories/${id}`),

    // 标签
    listTags: () => client.get<TagVO[]>('/admin/tags'),
    createTag: (payload: { name: string; slug?: string; color?: string }) =>
      client.post<TagVO>('/admin/tags', payload),
    updateTag: (id: number, payload: { name: string; slug?: string; color?: string }) =>
      client.put<TagVO>(`/admin/tags/${id}`, payload),
    deleteTag: (id: number) => client.delete<void>(`/admin/tags/${id}`),

    // 评论
    listComments: (params?: { page?: number; size?: number; status?: string }) =>
      client.get<PageResult<CommentVO>>('/admin/comments', { params }),
    updateCommentStatus: (id: number, status: string) =>
      client.put<void>(`/admin/comments/${id}/status`, { status }),
    deleteComment: (id: number) => client.delete<void>(`/admin/comments/${id}`),

    // 留言
    listMessages: (params?: { page?: number; size?: number; status?: string }) =>
      client.get<PageResult<BlogMessage>>('/admin/messages', { params }),
    updateMessageStatus: (id: number, status: string) =>
      client.put<void>(`/admin/messages/${id}/status`, { status }),
    deleteMessage: (id: number) => client.delete<void>(`/admin/messages/${id}`),

    // 公告
    listNotices: () => client.get<BlogNotice[]>('/admin/notices'),
    createNotice: (payload: { title: string; content: string; isActive?: boolean; sortOrder?: number }) =>
      client.post<BlogNotice>('/admin/notices', payload),
    updateNotice: (id: number, payload: { title: string; content: string; isActive?: boolean; sortOrder?: number }) =>
      client.put<BlogNotice>(`/admin/notices/${id}`, payload),
    deleteNotice: (id: number) => client.delete<void>(`/admin/notices/${id}`),

    // 友链
    listFriendLinks: () => client.get<BlogFriendLink[]>('/admin/friend-links'),
    createFriendLink: (payload: { name: string; url: string; avatar?: string; description?: string; sortOrder?: number; status?: number }) =>
      client.post<BlogFriendLink>('/admin/friend-links', payload),
    updateFriendLink: (id: number, payload: { name: string; url: string; avatar?: string; description?: string; sortOrder?: number; status?: number }) =>
      client.put<BlogFriendLink>(`/admin/friend-links/${id}`, payload),
    deleteFriendLink: (id: number) => client.delete<void>(`/admin/friend-links/${id}`),

    // 站点与关于我配置
    getSettings: () => client.get<Record<string, string>>('/admin/settings'),
    updateSettings: (updates: Record<string, string>) => client.put<Record<string, string>>('/admin/settings', updates)
  };
}
