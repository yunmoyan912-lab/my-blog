import type { Metadata } from 'next';
import Link from 'next/link';
import { FolderOpen, Hash } from 'lucide-react';
import { getServerPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '分类与标签' };

type Props = {
  searchParams: Promise<{ category?: string; tag?: string }>;
};

export default async function TopicsPage({ searchParams }: Props) {
  const { category, tag } = await searchParams;
  const api = getServerPublicApi();

  const [categories, tags, filtered] = await Promise.all([
    api.listCategories({ cache: 'no-store' }),
    api.listTags({ cache: 'no-store' }),
    category || tag
      ? api.listArticles({ page: 1, size: 30, category, tag }, { cache: 'no-store' })
      : Promise.resolve(null)
  ]);

  return (
    <div className="space-y-4">
      <div className="card-base space-y-6 p-6 sm:p-8">
        <header className="flex items-center justify-between border-b border-dashed border-[var(--line-divider)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1.5 rounded-full bg-[var(--primary)]" />
            <h1 className="text-xl font-extrabold tracking-tight">分类与标签</h1>
          </div>
          <span className="text-xs text-[var(--muted)]">
            {categories.length} 个分类 · {tags.length} 个标签
          </span>
        </header>

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <FolderOpen className="h-4 w-4 text-[var(--primary)]" /> 文章分类
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {categories.map((cat) => {
              const active = category === cat.slug;
              return (
                <Link
                  key={cat.id}
                  href={`/topics?category=${cat.slug}`}
                  className={`rounded-xl border p-4 transition ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                      : 'border-[var(--line-divider)] bg-[var(--subtle-bg)]/50 hover:border-[var(--primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{cat.name}</span>
                    <span className="rounded-lg bg-[var(--btn-regular-bg)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--btn-regular-text)]">
                      {cat.articleCount}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">{cat.description}</p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Hash className="h-4 w-4 text-[var(--primary)]" /> 标签云
          </h2>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => {
              const active = tag === t.slug;
              return (
                <Link
                  key={t.id}
                  href={`/topics?tag=${t.slug}`}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[var(--primary)] text-white'
                      : 'bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] hover:bg-[var(--primary)] hover:text-white'
                  }`}
                >
                  <span># {t.name}</span>
                  <span className="opacity-70">{t.articleCount}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {filtered && (
        <section className="card-base space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-dashed border-[var(--line-divider)] pb-3">
            <h2 className="text-base font-bold">筛选结果（{filtered.total} 篇）</h2>
            <Link href="/topics" className="text-xs font-semibold text-[var(--primary)] hover:underline">
              清除筛选
            </Link>
          </div>
          {filtered.records.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--muted)]">该主题下暂无文章</div>
          ) : (
            <div className="space-y-2.5">
              {filtered.records.map((post) => (
                <Link
                  key={post.id}
                  href={`/posts/${post.slug}`}
                  className="group block rounded-xl border border-[var(--line-divider)] p-4 transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                    <span>{post.categoryName || '未分类'}</span>
                    <time className="font-mono">{(post.publishedAt || post.createdAt || '').slice(0, 10)}</time>
                  </div>
                  <h3 className="mt-1 font-bold group-hover:text-[var(--primary)]">{post.title}</h3>
                  {post.summary && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">{post.summary}</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
