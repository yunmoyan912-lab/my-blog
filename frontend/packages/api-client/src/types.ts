export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResult<T> {
  records: T[];
  total: number;
  page: number;
  size: number;
}

export interface LoginUser {
  id: number;
  username: string;
  nickname: string;
  role: 'ADMIN' | 'USER' | string;
}

export interface AuthTokenVO {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: LoginUser;
}

export interface CategoryVO {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  articleCount: number;
  createdAt?: string;
}

export interface TagVO {
  id: number;
  name: string;
  slug: string;
  color: string;
  articleCount: number;
  createdAt?: string;
}

export type ArticleStatus = 'DRAFT' | 'PUBLISHED' | 'TRASH';

export interface ArticleSummaryVO {
  id: number;
  title: string;
  slug: string;
  summary?: string | null;
  coverUrl?: string | null;
  status: ArticleStatus;
  isPinned: boolean;
  viewsCount: number;
  likesCount: number;
  wordCount: number;
  categoryId?: number | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  tags: TagVO[];
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface ArticleNavVO {
  id: number;
  title: string;
  slug: string;
}

export interface ArticleDetailVO {
  id: number;
  title: string;
  slug: string;
  summary?: string | null;
  contentMd: string;
  coverUrl?: string | null;
  status: ArticleStatus;
  isPinned: boolean;
  viewsCount: number;
  likesCount: number;
  liked: boolean;
  wordCount: number;
  categoryId?: number | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  tags: TagVO[];
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  prevArticle?: ArticleNavVO | null;
  nextArticle?: ArticleNavVO | null;
}

export interface ArticleUpsertPayload {
  title: string;
  slug?: string;
  categoryId?: number | null;
  summary?: string;
  contentMd: string;
  coverUrl?: string;
  status?: 'DRAFT' | 'PUBLISHED';
  isPinned?: boolean;
  tagIds?: number[];
}

export interface CommentVO {
  id: number;
  articleId: number;
  articleTitle?: string | null;
  parentId?: number | null;
  replyToId?: number | null;
  replyToNickname?: string | null;
  nickname: string;
  email?: string | null;
  avatar?: string | null;
  content: string;
  likesCount: number;
  status: 'APPROVED' | 'PENDING' | 'DELETED' | string;
  createdAt: string;
  replies: CommentVO[];
}

export interface CommentCreatePayload {
  parentId?: number | null;
  replyToId?: number | null;
  nickname: string;
  email?: string;
  content: string;
}

export interface BlogMessage {
  id: number;
  nickname: string;
  email?: string | null;
  avatar?: string | null;
  content: string;
  ipAddress?: string | null;
  status: 'APPROVED' | 'HIDDEN' | string;
  createdAt: string;
}

export interface MessageCreatePayload {
  nickname: string;
  email?: string;
  content: string;
}

export interface BlogFriendLink {
  id: number;
  name: string;
  url: string;
  avatar?: string | null;
  description?: string | null;
  sortOrder: number;
  status: number;
  createdAt?: string;
}

export interface BlogNotice {
  id: number;
  title: string;
  content: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface LikeResultVO {
  liked: boolean;
  likesCount: number;
}

export interface SiteOverviewVO {
  settings: Record<string, string>;
  articleCount: number;
  categoryCount: number;
  tagCount: number;
  totalViews: number;
  totalLikes: number;
  notices: BlogNotice[];
}

export interface DashboardVO {
  publishedArticles: number;
  draftArticles: number;
  trashArticles: number;
  totalViews: number;
  totalLikes: number;
  categoryCount: number;
  tagCount: number;
  commentCount: number;
  messageCount: number;
  redisStatus: string;
  recentArticles: ArticleSummaryVO[];
  recentComments: CommentVO[];
}
