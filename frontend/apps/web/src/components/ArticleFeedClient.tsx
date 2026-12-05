'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  Heart,
  Pin,
  Tag
} from 'lucide-react';
import type { ArticleSummaryVO, CategoryVO, PageResult } from '@myblog/api-client';
import { browserPublicApi } from '@/lib/api';

interface Props {
  initialPage: PageResult<ArticleSummaryVO>;
  categories: CategoryVO[];
}

/**
 * Fuwari 标志性宽卡片文章流：左侧彩色竖条标题 + 浅色方块图标元数据 + 右侧滑入箭头按钮。
 */
export function ArticleFeedClient({ initialPage, categories }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const isInitialState = selectedCategory === '' && page === 1;

  const { data, isFetching } = useQuery({
    queryKey: ['public-articles', selectedCategory, page],
    queryFn: () =>
      browserPublicApi.listArticles({
        page,
        size: 10,
        category: selectedCategory || undefined
      }),
    initialData: isInitialState ? initialPage : undefined
  });

  const result = data ?? initialPage;
  const totalPages = Math.max(1, Math.ceil(result.total / result.size));

  return (
    <div className="space-y-4">
      {/* Compact Category Quick Filter Strip */}
      <div className="card-base flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setPage(1);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              selectedCategory === ''
                ? 'bg-[var(--primary)] text-white shadow-xs'
                : 'bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] hover:bg-[var(--primary-soft-hover)]'
            }`}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.slug
                  ? 'bg-[var(--primary)] text-white shadow-xs'
                  : 'bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] hover:bg-[var(--primary-soft-hover)]'
              }`}
            >
              {cat.name}
              <span className="ml-1 opacity-70">{cat.articleCount}</span>
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--muted)]">
          {isFetching ? '加载中...' : `共 ${result.total} 篇`}
        </span>
      </div>

      {/* Fuwari Wide Post Cards */}
      {result.records.length === 0 ? (
        <div className="card-base py-16 text-center text-sm text-[var(--muted)]">
          该分类下暂无已发布文章
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {result.records.map((post) => {
            const readMinutes = Math.max(1, Math.round((post.wordCount || 300) / 300));
            return (
              <article
                key={post.id}
                className="card-base group relative flex flex-col overflow-hidden sm:flex-row"
              >
                {/* Left Content Body */}
                <div className="min-w-0 flex-1 p-5 sm:p-6">
                  {/* Title with Fuwari Left Accent Bar */}
                  <Link
                    href={`/posts/${post.slug}`}
                    className="relative flex items-start gap-2.5 text-lg font-bold leading-snug tracking-tight text-[var(--ink)] transition group-hover:text-[var(--primary)] sm:text-xl"
                  >
                    <span className="mt-1.5 h-5 w-1 shrink-0 rounded-full bg-[var(--primary)] transition-transform duration-200 group-hover:scale-y-125" />
                    <span className="flex-1">
                      {post.isPinned && (
                        <span className="mr-2 inline-flex items-center gap-0.5 rounded-md bg-[var(--primary-soft)] px-2 py-0.5 align-middle text-[11px] font-semibold text-[var(--primary)]">
                          <Pin className="h-3 w-3" /> 置顶
                        </span>
                      )}
                      {post.title}
                    </span>
                  </Link>

                  {/* Fuwari Tinted Square Icon Metadata Row */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
                        <Calendar className="h-3.5 w-3.5" />
                      </span>
                      {(post.publishedAt || post.createdAt || '').slice(0, 10)}
                    </span>

                    <Link
                      href={post.categorySlug ? `/topics?category=${post.categorySlug}` : '/topics'}
                      className="inline-flex items-center gap-1.5 hover:text-[var(--primary)]"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
                        <FolderOpen className="h-3.5 w-3.5" />
                      </span>
                      {post.categoryName || '未分类'}
                    </Link>

                    {post.tags.length > 0 && (
                      <span className="hidden items-center gap-1.5 sm:inline-flex">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
                          <Tag className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex items-center gap-1">
                          {post.tags.slice(0, 3).map((t, idx) => (
                            <span key={t.id}>
                              {idx > 0 && <span className="mx-1 opacity-40">/</span>}
                              <Link href={`/topics?tag=${t.slug}`} className="hover:text-[var(--primary)]">
                                {t.name}
                              </Link>
                            </span>
                          ))}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Summary Excerpt */}
                  {post.summary && (
                    <p className="mt-3.5 line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                      {post.summary}
                    </p>
                  )}

                  {/* Bottom Word Count / Read Time / Views / Likes */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 opacity-75" /> {post.wordCount} 字
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 opacity-75" /> {readMinutes} 分钟
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 opacity-75" /> {post.viewsCount} 阅读
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 opacity-75" /> {post.likesCount} 点赞
                    </span>
                  </div>
                </div>

                {/* Fuwari Signature Right-Side Enter Strip (or Cover) */}
                {post.coverUrl ? (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="relative block h-44 w-full shrink-0 overflow-hidden sm:h-auto sm:w-52"
                  >
                    <img
                      src={post.coverUrl}
                      alt={post.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                ) : (
                  <Link
                    href={`/posts/${post.slug}`}
                    aria-label={`阅读 ${post.title}`}
                    className="hidden w-12 shrink-0 items-center justify-center bg-[var(--btn-regular-bg)] text-[var(--primary)] transition hover:bg-[var(--primary-soft-hover)] sm:my-3 sm:mr-3 sm:flex sm:rounded-xl"
                  >
                    <ChevronRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="card-base inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold hover:text-[var(--primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> 上一页
          </button>
          <span className="card-base px-4 py-2 font-mono text-xs font-semibold">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="card-base inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold hover:text-[var(--primary)] disabled:opacity-40"
          >
            下一页 <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
