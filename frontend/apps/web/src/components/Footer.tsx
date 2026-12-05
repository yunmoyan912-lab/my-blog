import Link from 'next/link';
import type { SiteOverviewVO } from '@myblog/api-client';

export function Footer({ overview }: { overview: SiteOverviewVO | null }) {
  const settings = overview?.settings ?? {};
  const title = settings.site_title || 'yunmo.Notes';
  const startDate = settings.site_start_date || '2026-07-01';
  const runningDays = Math.max(
    1,
    Math.floor((Date.now() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))
  );

  return (
    <footer className="card-base mt-6 px-6 py-5 text-center text-xs text-[var(--muted)]">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div>
          © {new Date().getFullYear()}{' '}
          <span className="font-semibold text-[var(--ink)]">{title}</span> · 已稳定运行{' '}
          <span className="font-semibold text-[var(--primary)]">{runningDays}</span> 天
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span>Spring Boot 3 + Next.js 15 SSR</span>
          <span>·</span>
          <Link href="/archives" className="hover:text-[var(--primary)]">
            归档
          </Link>
          <Link href="/guestbook" className="hover:text-[var(--primary)]">
            留言板
          </Link>
          <a
            href="http://localhost:5173"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--primary)]"
          >
            管理后台
          </a>
        </div>
      </div>
    </footer>
  );
}
