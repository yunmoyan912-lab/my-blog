import Link from 'next/link';
import { Bell, Github, Mail, Settings } from 'lucide-react';
import type { CategoryVO, SiteOverviewVO, TagVO } from '@myblog/api-client';

interface SidebarProps {
  overview: SiteOverviewVO | null;
  categories: CategoryVO[];
  tags: TagVO[];
}

/**
 * Fuwari 标志性左侧固定栏：全宽圆角二次元头像名片 + 站点公告 + 分类列表 + 标签云。
 */
export function Sidebar({ overview, categories, tags }: SidebarProps) {
  const settings = overview?.settings ?? {};
  const authorName = settings.author_name || 'yunmo';
  const authorBio = settings.author_bio || '专注 Spring Boot 后端架构、分布式缓存与 Next.js 前端工程化。';
  const avatarUrl = settings.author_avatar || '/avatar.jpg';
  const githubUrl = settings.github_url || 'https://github.com';
  const email = settings.email || 'admin@myblog.dev';
  const topNotice = overview?.notices?.[0];

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-[276px]">
      {/* Profile Card (Fuwari Signature Full-Width Square Avatar) */}
      <div className="card-base p-4">
        <Link
          href="/about"
          className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-[var(--subtle-bg)]"
        >
          <img
            src={avatarUrl}
            alt={authorName}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/0 transition duration-300 group-hover:bg-black/15" />
        </Link>

        <div className="mt-4 px-1 text-center">
          <div className="text-xl font-bold tracking-tight text-[var(--ink)]">{authorName}</div>
          <div className="mx-auto my-2 h-1 w-6 rounded-full bg-[var(--primary)]" />
          <p className="text-xs leading-relaxed text-[var(--muted)]">{authorBio}</p>

          {/* Social Icon Buttons */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] transition hover:bg-[var(--primary)] hover:text-white"
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href={`mailto:${email}`}
              title="发送邮件"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] transition hover:bg-[var(--primary)] hover:text-white"
            >
              <Mail className="h-4 w-4" />
            </a>
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noopener noreferrer"
              title="进入管理后台"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--btn-regular-text)] transition hover:bg-[var(--primary)] hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </a>
          </div>

          {/* 3-Column Stats */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--line-divider)] border-t border-[var(--line-divider)] pt-3.5 text-center">
            <div>
              <div className="text-sm font-bold text-[var(--ink)]">{overview?.articleCount ?? 0}</div>
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">文章</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--ink)]">{overview?.categoryCount ?? 0}</div>
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">分类</div>
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--ink)]">{overview?.totalViews ?? 0}</div>
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">阅读</div>
            </div>
          </div>
        </div>
      </div>

      {/* Notice Widget */}
      {topNotice && (
        <div className="card-base p-4">
          <div className="mb-2.5 flex items-center gap-2 text-sm font-bold">
            <span className="h-4 w-1 rounded-full bg-[var(--primary)]" />
            <Bell className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>{topNotice.title}</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted)]">{topNotice.content}</p>
        </div>
      )}

      {/* Sticky Categories + Tags Group */}
      <div className="flex flex-col gap-4 lg:sticky lg:top-20">
        {/* Categories Card */}
        <div className="card-base p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold">
            <span className="h-4 w-1 rounded-full bg-[var(--primary)]" />
            <span>分类</span>
          </div>
          <div className="flex flex-col gap-1">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/topics?category=${cat.slug}`}
                className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--ink)]/85 transition hover:bg-[var(--primary-soft)] hover:pl-3.5 hover:text-[var(--primary)]"
              >
                <span className="truncate">{cat.name}</span>
                <span className="rounded-lg bg-[var(--btn-regular-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--btn-regular-text)] transition group-hover:bg-[var(--primary)] group-hover:text-white">
                  {cat.articleCount}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Tags Cloud Card */}
        <div className="card-base p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold">
            <span className="h-4 w-1 rounded-full bg-[var(--primary)]" />
            <span>标签</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <Link
                key={t.id}
                href={`/topics?tag=${t.slug}`}
                className="rounded-lg bg-[var(--btn-regular-bg)] px-2.5 py-1 text-xs font-medium text-[var(--btn-regular-text)] transition hover:bg-[var(--primary)] hover:text-white"
              >
                {t.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
