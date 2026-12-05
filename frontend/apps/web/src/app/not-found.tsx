import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="font-mono text-6xl font-extrabold text-[var(--accent)]">404</div>
      <h1 className="mt-4 text-xl font-bold">页面走丢了</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">你访问的文章或页面可能已被移动或删除。</p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
      >
        返回首页
      </Link>
    </div>
  );
}
