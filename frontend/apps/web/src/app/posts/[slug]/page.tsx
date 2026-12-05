import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  ListTree
} from 'lucide-react';
import { renderMarkdownWithShiki } from '@myblog/markdown';
import { getServerPublicApi } from '@/lib/api';
import { ArticleActionRail, ReadingProgress } from '@/components/ReadingEnhancements';
import { CommentSection } from '@/components/CommentSection';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await getServerPublicApi().getArticle(slug, { cache: 'no-store' });
    return {
      title: article.title,
      description: article.summary || article.title,
      openGraph: {
        title: article.title,
        description: article.summary || article.title,
        type: 'article'
      }
    };
  } catch {
    return { title: '文章不存在' };
  }
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const api = getServerPublicApi();

  let article;
  try {
    article = await api.getArticle(slug, { cache: 'no-store' });
  } catch {
    notFound();
  }

  const [{ html, toc }, comments] = await Promise.all([
    renderMarkdownWithShiki(article.contentMd),
    api.listComments(article.id, { cache: 'no-store' })
  ]);

  const readMinutes = Math.max(1, Math.round((article.wordCount || 300) / 300));

  return (
    <div className="space-y-4">
      <ReadingProgress />

      {/* Main Fuwari Article Card */}
      <article className="card-base p-6 sm:p-9">
        {/* Word Count & Read Time Badge Row */}
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
              <FileText className="h-3.5 w-3.5" />
            </span>
            {article.wordCount} 字
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
              <Clock className="h-3.5 w-3.5" />
            </span>
            约 {readMinutes} 分钟
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)]">
              <Eye className="h-3.5 w-3.5" />
            </span>
            {article.viewsCount} 次阅读
          </span>
        </div>

        {/* Title */}
        <h1 className="relative flex items-start gap-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          <span className="mt-1.5 h-7 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
          <span>{article.title}</span>
        </h1>

        {/* Date, Category & Tags */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-dashed border-[var(--line-divider)] pb-5 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
            {(article.publishedAt || article.createdAt || '').slice(0, 10)}
          </span>
          {article.categorySlug && (
            <Link
              href={`/topics?category=${article.categorySlug}`}
              className="inline-flex items-center gap-1.5 hover:text-[var(--primary)]"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--primary)]" />
              {article.categoryName}
            </Link>
          )}
          <div className="flex flex-wrap gap-1.5">
            {article.tags.map((t) => (
              <Link
                key={t.id}
                href={`/topics?tag=${t.slug}`}
                className="rounded-lg bg-[var(--btn-regular-bg)] px-2.5 py-0.5 font-medium text-[var(--btn-regular-text)] transition hover:bg-[var(--primary)] hover:text-white"
              >
                # {t.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Inline Compact TOC Box */}
        {toc.length > 0 && (
          <details open className="mt-5 rounded-xl border border-[var(--line-divider)] bg-[var(--subtle-bg)]/70 p-4">
            <summary className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <ListTree className="h-4 w-4 text-[var(--primary)]" />
              <span>文章目录 ({toc.length})</span>
            </summary>
            <ul className="mt-3 space-y-1.5 text-xs">
              {toc.map((item) => (
                <li key={item.id} className={item.level === 3 ? 'pl-4' : ''}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex items-center gap-2 text-[var(--muted)] transition hover:text-[var(--primary)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]/60" />
                    <span>{item.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Shiki Server-Rendered Markdown */}
        <div className="prose-blog mt-6" dangerouslySetInnerHTML={{ __html: html }} />

        {/* Bottom Optimistic Like & Share Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--line-divider)] bg-[var(--subtle-bg)]/60 px-5 py-4">
          <div className="text-xs text-[var(--muted)]">
            如果这篇文章对你有帮助，欢迎点颗赞或在下方评论区交流！
          </div>
          <ArticleActionRail
            articleId={article.id}
            initialLiked={article.liked}
            initialLikes={article.likesCount}
          />
        </div>
      </article>

      {/* Fuwari Prev / Next Cards */}
      <nav className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {article.prevArticle ? (
          <Link
            href={`/posts/${article.prevArticle.slug}`}
            className="card-base group flex items-center gap-3 p-4 hover:border-[var(--primary)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--primary)] transition group-hover:-translate-x-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] text-[var(--muted)]">上一篇</div>
              <div className="truncate text-sm font-bold group-hover:text-[var(--primary)]">
                {article.prevArticle.title}
              </div>
            </div>
          </Link>
        ) : (
          <div className="card-base flex items-center p-4 text-xs text-[var(--muted)] opacity-60">
            已经是第一篇文章了
          </div>
        )}

        {article.nextArticle ? (
          <Link
            href={`/posts/${article.nextArticle.slug}`}
            className="card-base group flex items-center justify-end gap-3 p-4 text-right hover:border-[var(--primary)]"
          >
            <div className="min-w-0">
              <div className="text-[11px] text-[var(--muted)]">下一篇</div>
              <div className="truncate text-sm font-bold group-hover:text-[var(--primary)]">
                {article.nextArticle.title}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--primary)] transition group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <div className="card-base flex items-center justify-end p-4 text-xs text-[var(--muted)] opacity-60">
            已经是最新一篇了
          </div>
        )}
      </nav>

      {/* 2-Level Nested Comments */}
      <CommentSection articleId={article.id} initialComments={comments} />
    </div>
  );
}
