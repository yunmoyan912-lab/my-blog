import type { BlogHttpClient, RequestOptions } from './client';
import type {
  ArticleDetailVO,
  ArticleSummaryVO,
  BlogFriendLink,
  BlogMessage,
  BlogNotice,
  CategoryVO,
  CommentCreatePayload,
  CommentVO,
  LikeResultVO,
  MessageCreatePayload,
  PageResult,
  SiteOverviewVO,
  TagVO
} from './types';

export function createPublicApi(client: BlogHttpClient) {
  return {
    getOverview: (opts?: RequestOptions) =>
      client.get<SiteOverviewVO>('/public/overview', { skipAuth: true, ...opts }),

    listArticles: (
      params?: { page?: number; size?: number; category?: string; tag?: string; keyword?: string },
      opts?: RequestOptions
    ) =>
      client.get<PageResult<ArticleSummaryVO>>('/public/articles', {
        skipAuth: true,
        params,
        ...opts
      }),

    getArticle: (slugOrId: string | number, opts?: RequestOptions) =>
      client.get<ArticleDetailVO>(`/public/articles/${encodeURIComponent(String(slugOrId))}`, {
        skipAuth: true,
        ...opts
      }),

    toggleArticleLike: (articleId: number) =>
      client.post<LikeResultVO>(`/public/articles/${articleId}/like`, undefined, { skipAuth: true }),

    listArchives: (opts?: RequestOptions) =>
      client.get<ArticleSummaryVO[]>('/public/archives', { skipAuth: true, ...opts }),

    listCategories: (opts?: RequestOptions) =>
      client.get<CategoryVO[]>('/public/categories', { skipAuth: true, ...opts }),

    listTags: (opts?: RequestOptions) =>
      client.get<TagVO[]>('/public/tags', { skipAuth: true, ...opts }),

    listComments: (articleId: number, opts?: RequestOptions) =>
      client.get<CommentVO[]>(`/public/articles/${articleId}/comments`, { skipAuth: true, ...opts }),

    createComment: (articleId: number, payload: CommentCreatePayload) =>
      client.post<CommentVO>(`/public/articles/${articleId}/comments`, payload, { skipAuth: true }),

    toggleCommentLike: (commentId: number) =>
      client.post<LikeResultVO>(`/public/comments/${commentId}/like`, undefined, { skipAuth: true }),

    listMessages: (params?: { page?: number; size?: number }, opts?: RequestOptions) =>
      client.get<PageResult<BlogMessage>>('/public/messages', { skipAuth: true, params, ...opts }),

    createMessage: (payload: MessageCreatePayload) =>
      client.post<BlogMessage>('/public/messages', payload, { skipAuth: true }),

    listFriendLinks: (opts?: RequestOptions) =>
      client.get<BlogFriendLink[]>('/public/friend-links', { skipAuth: true, ...opts }),

    listNotices: (opts?: RequestOptions) =>
      client.get<BlogNotice[]>('/public/notices', { skipAuth: true, ...opts }),

    getAbout: (opts?: RequestOptions) =>
      client.get<{ aboutMd: string }>('/public/about', { skipAuth: true, ...opts })
  };
}
