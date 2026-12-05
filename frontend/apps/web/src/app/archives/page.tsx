import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '归档时间轴' };

/**
 * Fuwari 经典归档时间轴：左侧大字年份 + 中间圆点虚线连接线 + 右侧文章标题与标签。
 */
export default async function ArchivesPage() {
  const articles = await getServerPublicApi().listArchives({ cache: 'no-store' });

  const byYear = new Map<string, typeof articles>();
  for (const item of articles) {
    const year = (item.publishedAt || item.createdAt || '2026').slice(0, 4);
    const list = byYear.get(year) ?? [];
    list.push(item);
    byYear.set(year, list);
  }

  return (
    <div className="card-base p-6 sm:p-8">
      <div className="mb-6 flex items-center justify-between border-b border-dashed border-[var(--line-divider)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1.5 rounded-full bg-[var(--primary)]" />
          <h1 className="text-xl font-extrabold tracking-tight">归档时间轴</h1>
        </div>
        <span className="rounded-lg bg-[var(--btn-regular-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--btn-regular-text)]">
          共 {articles.length} 篇
        </span>
      </div>

      <div className="space-y-8">
        {Array.from(byYear.entries()).map(([year, list]) => (
          <section key={year}>
            {/* Year Header Row */}
            <div className="mb-3 flex items-center gap-4">
              <div className="w-16 text-right font-mono text-2xl font-extrabold text-[var(--ink)]">
                {year}
              </div>
              <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--primary)] bg-[var(--card-bg)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
              </div>
              <div className="text-xs font-medium text-[var(--muted)]">{list.length} 篇文章</div>
            </div>

            {/* Posts List with Vertical Dashed Rail */}
            <div className="space-y-1">
              {list.map((post) => (
                <Link
                  key={post.id}
                  href={`/posts/${post.slug}`}
                  className="group flex items-center gap-4 rounded-xl px-2 py-2.5 transition hover:bg-[var(--primary-soft)]"
                >
                  <time className="w-14 shrink-0 text-right font-mono text-xs text-[var(--muted)]">
                    {(post.publishedAt || post.createdAt || '').slice(5, 10)}
                  </time>
                  <div className="relative flex w-4 shrink-0 items-center justify-center">
                    <span className="h-2 w-2 rounded-full bg-[var(--primary)]/50 transition-all duration-200 group-hover:h-4 group-hover:bg-[var(--primary)]" />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--ink)] transition group-hover:translate-x-0.5 group-hover:text-[var(--primary)]">
                    {post.title}
                  </span>
                  {post.categoryName && (
                    <span className="hidden shrink-0 rounded-lg bg-[var(--subtle-bg)] px-2 py-0.5 text-[11px] text-[var(--muted)] sm:inline">
                      {post.categoryName}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
