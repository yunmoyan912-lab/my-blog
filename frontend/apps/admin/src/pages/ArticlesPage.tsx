import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, PenSquare, Pin, RotateCcw, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/adminApi';

const TABS = [
  { key: 'ALL', label: '全部文章' },
  { key: 'PUBLISHED', label: '已发布' },
  { key: 'DRAFT', label: '草稿箱' },
  { key: 'TRASH', label: '回收站' }
];

export function ArticlesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || 'ALL';
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-articles', status, keyword, page],
    queryFn: () => adminApi.listArticles({ page, size: 10, status, keyword: keyword.trim() || undefined })
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
  };

  const pinMutation = useMutation({ mutationFn: (id: number) => adminApi.togglePin(id), onSuccess: invalidate });
  const trashMutation = useMutation({ mutationFn: (id: number) => adminApi.moveToTrash(id), onSuccess: invalidate });
  const restoreMutation = useMutation({ mutationFn: (id: number) => adminApi.restoreFromTrash(id), onSuccess: invalidate });
  const deleteMutation = useMutation({ mutationFn: (id: number) => adminApi.deletePermanently(id), onSuccess: invalidate });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">文章管理</h1>
        <Link
          to="/articles/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <PenSquare className="h-3.5 w-3.5" /> 新建文章
        </Link>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setSearchParams(t.key === 'ALL' ? {} : { status: t.key });
                setPage(1);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                status === t.key
                  ? 'bg-[var(--accent)] text-white'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs">
          <Search className="h-3.5 w-3.5 text-[var(--muted)]" />
          <input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="搜索标题或 slug..."
            className="w-44 bg-transparent outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--subtle)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-semibold">标题</th>
              <th className="px-4 py-3 font-semibold">分类 / 标签</th>
              <th className="px-4 py-3 font-semibold">状态</th>
              <th className="px-4 py-3 font-semibold">阅读 / 点赞</th>
              <th className="px-4 py-3 font-semibold">更新时间</th>
              <th className="px-4 py-3 text-right font-semibold">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[var(--muted)]">
                  加载中...
                </td>
              </tr>
            ) : !data || data.records.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[var(--muted)]">
                  暂无文章数据
                </td>
              </tr>
            ) : (
              data.records.map((art) => (
                <tr key={art.id} className="hover:bg-[var(--subtle)]/50">
                  <td className="max-w-xs px-4 py-3">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {art.isPinned && <Pin className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                      <span className="truncate">{art.title}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--muted)]">/{art.slug}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{art.categoryName || '未分类'}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {art.tags.map((t) => (
                        <span key={t.id} className="rounded bg-[var(--subtle)] px-1.5 py-0.5 text-[10px]">
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        art.status === 'PUBLISHED'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : art.status === 'TRASH'
                          ? 'bg-rose-500/10 text-rose-500'
                          : 'bg-amber-500/10 text-amber-600'
                      }`}
                    >
                      {art.status === 'PUBLISHED' ? '已发布' : art.status === 'TRASH' ? '回收站' : '草稿'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {art.viewsCount} / {art.likesCount}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">{(art.updatedAt || '').slice(0, 16)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {art.status !== 'TRASH' ? (
                        <>
                          <Link
                            to={`/articles/${art.id}/edit`}
                            className="rounded-lg border border-[var(--border)] p-1.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            title="编辑"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => pinMutation.mutate(art.id)}
                            className={`rounded-lg border p-1.5 ${
                              art.isPinned
                                ? 'border-amber-500 text-amber-500'
                                : 'border-[var(--border)] hover:border-amber-500'
                            }`}
                            title={art.isPinned ? '取消置顶' : '置顶'}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => trashMutation.mutate(art.id)}
                            className="rounded-lg border border-[var(--border)] p-1.5 text-rose-500 hover:border-rose-500"
                            title="移入回收站"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => restoreMutation.mutate(art.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2.5 py-1 text-emerald-600 hover:bg-emerald-500/10"
                          >
                            <RotateCcw className="h-3 w-3" /> 恢复
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('彻底删除后不可恢复，确定继续吗？')) {
                                deleteMutation.mutate(art.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3 w-3" /> 彻底删除
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
