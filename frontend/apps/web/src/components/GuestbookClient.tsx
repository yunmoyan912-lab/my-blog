'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import type { BlogMessage, PageResult } from '@myblog/api-client';
import { browserPublicApi } from '@/lib/api';

export function GuestbookClient({ initialPage }: { initialPage: PageResult<BlogMessage> }) {
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [tip, setTip] = useState('');

  const { data = initialPage } = useQuery({
    queryKey: ['public-messages'],
    queryFn: () => browserPublicApi.listMessages({ page: 1, size: 30 }),
    initialData: initialPage
  });

  const mutation = useMutation({
    mutationFn: () =>
      browserPublicApi.createMessage({
        nickname: nickname.trim(),
        email: email.trim() || undefined,
        content: content.trim()
      }),
    onSuccess: () => {
      setContent('');
      setTip('留言发送成功！');
      queryClient.invalidateQueries({ queryKey: ['public-messages'] });
      setTimeout(() => setTip(''), 2500);
    },
    onError: (err: Error) => {
      setTip(err.message || '留言失败');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) {
      setTip('请填写昵称和留言内容');
      return;
    }
    setTip('');
    mutation.mutate();
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="你的昵称 *"
            maxLength={64}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="邮箱（选填，不公开）"
            maxLength={128}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="留下一句话，打个招呼吧..."
          maxLength={500}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--muted)]">{tip || `${content.length}/500`}</span>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {mutation.isPending ? '发送中...' : '发布留言'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.records.map((msg) => (
          <div
            key={msg.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                  {msg.nickname.slice(0, 1).toUpperCase()}
                </span>
                <span className="text-sm font-semibold">{msg.nickname}</span>
              </div>
              <time className="text-[11px] text-[var(--muted)]">{msg.createdAt}</time>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]/90">
              {msg.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
