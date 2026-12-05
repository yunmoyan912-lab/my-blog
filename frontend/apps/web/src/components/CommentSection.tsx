'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, MessageCircle, Reply, Send } from 'lucide-react';
import type { CommentVO } from '@myblog/api-client';
import { browserPublicApi } from '@/lib/api';

export function CommentSection({
  articleId,
  initialComments
}: {
  articleId: number;
  initialComments: CommentVO[];
}) {
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ parentId: number; replyToId: number; nickname: string } | null>(
    null
  );
  const [feedback, setFeedback] = useState<string>('');

  const { data: comments = initialComments } = useQuery({
    queryKey: ['article-comments', articleId],
    queryFn: () => browserPublicApi.listComments(articleId),
    initialData: initialComments
  });

  const createMutation = useMutation({
    mutationFn: () =>
      browserPublicApi.createComment(articleId, {
        parentId: replyTarget?.parentId ?? null,
        replyToId: replyTarget?.replyToId ?? null,
        nickname: nickname.trim(),
        email: email.trim() || undefined,
        content: content.trim()
      }),
    onSuccess: () => {
      setContent('');
      setReplyTarget(null);
      setFeedback('评论已发布！');
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] });
      setTimeout(() => setFeedback(''), 2500);
    },
    onError: (err: Error) => {
      setFeedback(err.message || '评论提交失败');
    }
  });

  const likeMutation = useMutation({
    mutationFn: (commentId: number) => browserPublicApi.toggleCommentLike(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !content.trim()) {
      setFeedback('请填写昵称和评论内容');
      return;
    }
    setFeedback('');
    createMutation.mutate();
  };

  const totalCount = comments.reduce((acc, c) => acc + 1 + (c.replies?.length ?? 0), 0);

  return (
    <section id="comments" className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="text-lg font-bold">讨论与评论</h2>
        </div>
        <span className="rounded-full bg-[var(--subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
          {totalCount} 条
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
        {replyTarget && (
          <div className="flex items-center justify-between rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-xs text-[var(--accent)]">
            <span>正在回复 @{replyTarget.nickname}</span>
            <button type="button" onClick={() => setReplyTarget(null)} className="underline">
              取消回复
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="你的昵称 *"
            maxLength={64}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="邮箱（选填，不公开）"
            maxLength={128}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={replyTarget ? `写下对 @${replyTarget.nickname} 的回复...` : '写下你的思考、问题或补充...'}
          maxLength={1000}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--muted)]">{feedback || `${content.length}/1000`}</span>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {createMutation.isPending ? '提交中...' : '发表评论'}
          </button>
        </div>
      </form>

      {/* 2-level Comment Tree */}
      <div className="mt-6 divide-y divide-[var(--border)]">
        {comments.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--muted)]">还没有评论，来做第一个发言的人吧。</p>
        ) : (
          comments.map((root) => (
            <div key={root.id} className="py-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
                  {root.nickname.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{root.nickname}</span>
                    <time className="text-[11px] text-[var(--muted)]">{root.createdAt}</time>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]/90">
                    {root.content}
                  </p>
                  <div className="mt-2.5 flex items-center gap-4 text-xs text-[var(--muted)]">
                    <button
                      type="button"
                      onClick={() =>
                        setReplyTarget({ parentId: root.id, replyToId: root.id, nickname: root.nickname })
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--accent)]"
                    >
                      <Reply className="h-3.5 w-3.5" /> 回复
                    </button>
                    <button
                      type="button"
                      onClick={() => likeMutation.mutate(root.id)}
                      className="inline-flex items-center gap-1 hover:text-rose-500"
                    >
                      <Heart className="h-3.5 w-3.5" /> {root.likesCount}
                    </button>
                  </div>

                  {/* Nested Replies */}
                  {root.replies && root.replies.length > 0 && (
                    <div className="mt-4 space-y-3 rounded-xl bg-[var(--subtle)]/70 p-3.5">
                      {root.replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-xs font-bold text-[var(--accent)]">
                            {reply.nickname.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold">
                                {reply.nickname}
                                {reply.replyToNickname && (
                                  <span className="ml-1.5 font-normal text-[var(--muted)]">
                                    回复 @{reply.replyToNickname}
                                  </span>
                                )}
                              </span>
                              <time className="text-[11px] text-[var(--muted)]">{reply.createdAt}</time>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{reply.content}</p>
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[var(--muted)]">
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyTarget({
                                    parentId: root.id,
                                    replyToId: reply.id,
                                    nickname: reply.nickname
                                  })
                                }
                                className="hover:text-[var(--accent)]"
                              >
                                回复
                              </button>
                              <button
                                type="button"
                                onClick={() => likeMutation.mutate(reply.id)}
                                className="inline-flex items-center gap-1 hover:text-rose-500"
                              >
                                <Heart className="h-3 w-3" /> {reply.likesCount}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
