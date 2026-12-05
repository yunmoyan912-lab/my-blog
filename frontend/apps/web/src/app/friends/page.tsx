import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getServerPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '友情链接' };

export default async function FriendsPage() {
  const links = await getServerPublicApi().listFriendLinks({ cache: 'no-store' });

  return (
    <div className="card-base p-6 sm:p-8">
      <header className="mb-6 flex items-center justify-between border-b border-dashed border-[var(--line-divider)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1.5 rounded-full bg-[var(--primary)]" />
          <h1 className="text-xl font-extrabold tracking-tight">友情链接</h1>
        </div>
        <span className="text-xs text-[var(--muted)]">共 {links.length} 个站点</span>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-start gap-3.5 rounded-xl border border-[var(--line-divider)] bg-[var(--subtle-bg)]/50 p-4 transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]/40"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-base font-bold text-[var(--btn-regular-text)]">
              {link.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-bold group-hover:text-[var(--primary)]">{link.name}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              </div>
              {link.description && (
                <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{link.description}</p>
              )}
              <div className="mt-1.5 truncate font-mono text-[11px] text-[var(--muted)]/80">{link.url}</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
