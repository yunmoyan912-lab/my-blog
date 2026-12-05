'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Home,
  Menu,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import { browserPublicApi } from '@/lib/api';
import { DEFAULT_HUE, useTheme } from './Providers';

const NAV_ITEMS = [
  { href: '/', label: '首页' },
  { href: '/archives', label: '归档' },
  { href: '/topics', label: '分类与标签' },
  { href: '/friends', label: '友链' },
  { href: '/guestbook', label: '留言板' },
  { href: '/about', label: '关于' }
];

const HUE_PRESETS = [
  { hue: 250, label: '暮空靛' },
  { hue: 215, label: '晴空蓝' },
  { hue: 345, label: '樱花粉' },
  { hue: 155, label: '森屿绿' },
  { hue: 35, label: '暖秋琥' }
];

export function Navbar({ siteTitle }: { siteTitle: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, hue, toggleTheme, setHue, resetHue } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setPaletteOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const { data: searchResult, isFetching } = useQuery({
    queryKey: ['public-search', keyword],
    queryFn: () => browserPublicApi.listArticles({ page: 1, size: 8, keyword: keyword.trim() }),
    enabled: searchOpen && keyword.trim().length > 0
  });

  return (
    <>
      <div className="fixed left-0 right-0 top-0 z-40 px-3 sm:px-4">
        <header className="mx-auto flex h-16 max-w-[1200px] items-center justify-between rounded-b-2xl border-x border-b border-[var(--line-divider)]/80 bg-[var(--card-bg)]/85 px-4 shadow-sm backdrop-blur-md transition-colors sm:px-6">
          {/* Brand */}
          <Link
            href="/"
            className="group flex items-center gap-2 rounded-xl px-2 py-1.5 font-bold text-[var(--primary)] transition hover:bg-[var(--primary-soft)]"
          >
            <Home className="h-4 w-4 transition group-hover:scale-110" />
            <span className="text-base tracking-tight">{siteTitle}</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                      : 'text-[var(--ink)]/80 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Search + Hue Palette + Dark Mode */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-[var(--subtle-bg)] px-3 py-2 text-xs text-[var(--muted)] transition hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
              aria-label="全局搜索"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline">搜索</span>
              <kbd className="hidden rounded bg-[var(--card-bg)] px-1.5 py-0.5 font-mono text-[10px] shadow-xs lg:inline">
                ⌘K
              </kbd>
            </button>

            {/* Fuwari Signature Hue Color Picker */}
            <div ref={paletteRef} className="relative">
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                  paletteOpen
                    ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'text-[var(--ink)]/75 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]'
                }`}
                aria-label="自定义主题色"
                title="自定义主题色相"
              >
                <Palette className="h-4 w-4" />
              </button>

              {paletteOpen && (
                <div className="absolute right-0 top-12 w-72 rounded-2xl border border-[var(--line-divider)] bg-[var(--card-bg)] p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="h-3.5 w-1 rounded-full bg-[var(--primary)]" />
                      <span>主题色相</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--primary)]">
                        {hue}°
                      </span>
                      {hue !== DEFAULT_HUE && (
                        <button
                          type="button"
                          onClick={resetHue}
                          className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--subtle-bg)] hover:text-[var(--primary)]"
                          title="恢复默认色相"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={hue}
                    onChange={(e) => setHue(Number(e.target.value))}
                    className="fuwari-hue-slider w-full cursor-pointer"
                  />

                  <div className="mt-3 flex items-center justify-between gap-1.5">
                    {HUE_PRESETS.map((p) => (
                      <button
                        key={p.hue}
                        type="button"
                        onClick={() => setHue(p.hue)}
                        className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] transition ${
                          hue === p.hue
                            ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary)]'
                            : 'text-[var(--muted)] hover:bg-[var(--subtle-bg)]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shadow-xs"
                          style={{ backgroundColor: `oklch(0.65 0.16 ${p.hue})` }}
                        />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink)]/75 transition hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
              aria-label="切换亮暗主题"
              title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink)]/80 hover:bg-[var(--primary-soft)] md:hidden"
              aria-label="导航菜单"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="mx-auto mt-2 max-w-[1200px] rounded-2xl border border-[var(--line-divider)] bg-[var(--card-bg)]/95 p-3 shadow-lg backdrop-blur-md md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Global Command Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--line-divider)] bg-[var(--card-bg)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--line-divider)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[var(--primary)]" />
              <input
                autoFocus
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="输入文章标题或摘要关键词..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--subtle-bg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {!keyword.trim() ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-[var(--muted)]">
                  <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                  <span>实时检索已发布文章（按 ESC 关闭）</span>
                </div>
              ) : isFetching ? (
                <div className="py-10 text-center text-xs text-[var(--muted)]">正在检索...</div>
              ) : searchResult && searchResult.records.length > 0 ? (
                <ul className="space-y-1">
                  {searchResult.records.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setKeyword('');
                          router.push(`/posts/${item.slug}`);
                        }}
                        className="flex w-full items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[var(--primary-soft)]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{item.title}</div>
                          {item.summary && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted)]">{item.summary}</p>
                          )}
                        </div>
                        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-10 text-center text-xs text-[var(--muted)]">未找到匹配的文章</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
