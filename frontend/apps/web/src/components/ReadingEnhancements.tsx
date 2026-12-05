'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Check, Heart, Link2, MessageSquare } from 'lucide-react';
import type { TocItem } from '@myblog/markdown';
import { browserPublicApi } from '@/lib/api';

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed left-0 top-0 z-50 h-0.5 w-full bg-transparent">
      <div
        className="h-full bg-[var(--accent)] transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

/**
 * 乐观更新文章点赞栏 + 复制链接 + 代码块一键复制挂载。
 */
export function ArticleActionRail({
  articleId,
  initialLiked,
  initialLikes
}: {
  articleId: number;
  initialLiked: boolean;
  initialLikes: number;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(initialLikes);
  const [copied, setCopied] = useState(false);

  // 为服务端渲染出来的代码块动态挂载一键复制按钮
  useEffect(() => {
    const blocks = document.querySelectorAll('.prose-blog pre');
    blocks.forEach((pre) => {
      if (pre.querySelector('.code-copy-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'code-copy-btn absolute right-2.5 top-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--ink)] transition';
      btn.textContent = '复制';
      btn.addEventListener('click', async () => {
        const text = pre.querySelector('code')?.textContent || '';
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = '已复制';
          setTimeout(() => (btn.textContent = '复制'), 1500);
        } catch {
          btn.textContent = '失败';
        }
      });
      pre.appendChild(btn);
    });
  }, [articleId]);

  const likeMutation = useMutation({
    mutationFn: () => browserPublicApi.toggleArticleLike(articleId),
    onMutate: () => {
      const prev = { liked, likesCount };
      const nextLiked = !liked;
      setLiked(nextLiked);
      setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
      return prev;
    },
    onSuccess: (res) => {
      setLiked(res.liked);
      setLikesCount(res.likesCount);
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) {
        setLiked(ctx.liked);
        setLikesCount(ctx.likesCount);
      }
    }
  });

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={likeMutation.isPending}
        onClick={() => likeMutation.mutate()}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
          liked
            ? 'border-rose-500 bg-rose-500/10 text-rose-500'
            : 'border-[var(--line-divider)] bg-[var(--card-bg)] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--primary)]'
        }`}
        title={liked ? '取消点赞' : '点赞文章'}
      >
        <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
        <span>{liked ? '已赞' : '点赞'} · {likesCount}</span>
      </button>

      <a
        href="#comments"
        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
        title="跳转到评论区"
      >
        <MessageSquare className="h-4 w-4" />
        <span>评论</span>
      </a>

      <button
        type="button"
        onClick={handleCopyUrl}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
        title="复制文章链接"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4" />}
        <span>{copied ? '已复制' : '分享'}</span>
      </button>
    </div>
  );
}

export function TableOfContents({ toc }: { toc: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>(toc[0]?.id || '');

  useEffect(() => {
    if (!toc.length) return;
    const onScroll = () => {
      let current = toc[0].id;
      for (const item of toc) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 120) {
          current = item.id;
        }
      }
      setActiveId(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [toc]);

  if (!toc.length) return null;

  return (
    <nav className="sticky top-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
        目录大纲
      </div>
      <ul className="space-y-1.5 text-xs">
        {toc.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id} className={item.level === 3 ? 'pl-3' : ''}>
              <a
                href={`#${item.id}`}
                className={`block truncate rounded-md px-2 py-1 transition ${
                  active
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
