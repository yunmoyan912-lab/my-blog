import type { Metadata } from 'next';
import { getServerPublicApi } from '@/lib/api';
import { GuestbookClient } from '@/components/GuestbookClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '留言板' };

export default async function GuestbookPage() {
  const initialPage = await getServerPublicApi().listMessages({ page: 1, size: 30 }, { cache: 'no-store' });

  return (
    <div className="card-base p-6 sm:p-8">
      <header className="mb-6 flex items-center justify-between border-b border-dashed border-[var(--line-divider)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1.5 rounded-full bg-[var(--primary)]" />
          <h1 className="text-xl font-extrabold tracking-tight">留言板</h1>
        </div>
        <span className="text-xs text-[var(--muted)]">已有 {initialPage.total} 条留言</span>
      </header>
      <GuestbookClient initialPage={initialPage} />
    </div>
  );
}
