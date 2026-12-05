import type { Metadata } from 'next';
import { renderMarkdownWithShiki } from '@myblog/markdown';
import { getServerPublicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '关于我' };

export default async function AboutPage() {
  const { aboutMd } = await getServerPublicApi().getAbout({ cache: 'no-store' });
  const { html } = await renderMarkdownWithShiki(aboutMd || '暂未填写关于我内容。');

  return (
    <article className="card-base p-6 sm:p-9">
      <header className="mb-6 flex items-center gap-2.5 border-b border-dashed border-[var(--line-divider)] pb-4">
        <span className="h-5 w-1.5 rounded-full bg-[var(--primary)]" />
        <h1 className="text-xl font-extrabold tracking-tight">关于我</h1>
      </header>
      <div className="prose-blog" dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}
