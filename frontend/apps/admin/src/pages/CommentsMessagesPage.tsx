import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, EyeOff, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/adminApi';

export function CommentsMessagesPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'comments' | 'messages'>('comments');

  const { data: commentsPage } = useQuery({
    queryKey: ['admin-comments'],
    queryFn: () => adminApi.listComments({ page: 1, size: 30 })
  });

  const { data: messagesPage } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: () => adminApi.listMessages({ page: 1, size: 30 })
  });

  const updateCommentStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => adminApi.updateCommentStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-comments'] })
  });
  const deleteComment = useMutation({
    mutationFn: (id: number) => adminApi.deleteComment(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-comments'] })
  });

  const updateMessageStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => adminApi.updateMessageStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-messages'] })
  });
  const deleteMessage = useMutation({
    mutationFn: (id: number) => adminApi.deleteMessage(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-messages'] })
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">评论与留言审核</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('comments')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
              tab === 'comments' ? 'bg-[var(--accent)] text-white' : 'border border-[var(--border)] bg-[var(--surface)]'
            }`}
          >
            文章评论 ({commentsPage?.total ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('messages')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
              tab === 'messages' ? 'bg-[var(--accent)] text-white' : 'border border-[var(--border)] bg-[var(--surface)]'
            }`}
          >
            留言板 ({messagesPage?.total ?? 0})
          </button>
        </div>
      </div>

      {tab === 'comments' ? (
        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {(commentsPage?.records ?? []).map((c) => (
            <div key={c.id} className="flex flex-col justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{c.nickname}</span>
                  {c.replyToNickname && <span className="text-[var(--muted)]">回复 @{c.replyToNickname}</span>}
                  <span className="rounded bg-[var(--subtle)] px-2 py-0.5 text-[11px] text-[var(--accent)]">
                    《{c.articleTitle}》
                  </span>
                  <span className="rounded-full bg-[var(--subtle)] px-2 py-0.5 text-[10px]">{c.status}</span>
                </div>
                <p className="mt-1.5 text-[var(--ink)]/90">{c.content}</p>
                <div className="mt-1 text-[11px] text-[var(--muted)]">{c.createdAt}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {c.status !== 'APPROVED' ? (
                  <button
                    type="button"
                    onClick={() => updateCommentStatus.mutate({ id: c.id, status: 'APPROVED' })}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2.5 py-1 text-emerald-600"
                  >
                    <Check className="h-3.5 w-3.5" /> 恢复展示
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateCommentStatus.mutate({ id: c.id, status: 'DELETED' })}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-amber-600"
                  >
                    <EyeOff className="h-3.5 w-3.5" /> 隐藏
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteComment.mutate(c.id)}
                  className="rounded-lg border border-[var(--border)] p-1.5 text-rose-500 hover:border-rose-500"
                  title="彻底删除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {(messagesPage?.records ?? []).map((m) => (
            <div key={m.id} className="flex flex-col justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold">{m.nickname}</span>
                  <span className="rounded-full bg-[var(--subtle)] px-2 py-0.5 text-[10px]">{m.status}</span>
                  <span className="text-[11px] text-[var(--muted)]">{m.createdAt}</span>
                </div>
                <p className="mt-1.5">{m.content}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateMessageStatus.mutate({ id: m.id, status: m.status === 'APPROVED' ? 'HIDDEN' : 'APPROVED' })
                  }
                  className="rounded-lg border border-[var(--border)] px-2.5 py-1 hover:border-[var(--accent)]"
                >
                  {m.status === 'APPROVED' ? '隐藏' : '展示'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteMessage.mutate(m.id)}
                  className="rounded-lg border border-[var(--border)] p-1.5 text-rose-500 hover:border-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
