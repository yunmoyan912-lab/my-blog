import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Database, Eye, FileText, Heart, MessageSquare, PenSquare, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/adminApi';

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard()
  });

  if (isLoading || !data) {
    return <div className="py-12 text-center text-sm text-[var(--muted)]">正在加载看板数据...</div>;
  }

  const cards = [
    { label: '已发布文章', value: data.publishedArticles, sub: `草稿 ${data.draftArticles} · 回收站 ${data.trashArticles}`, icon: FileText },
    { label: '累计阅读量', value: data.totalViews, sub: 'MySQL + 云服 Redis 实时聚合', icon: Eye },
    { label: '累计获赞数', value: data.totalLikes, sub: `分类 ${data.categoryCount} · 标签 ${data.tagCount}`, icon: Heart },
    { label: '互动总数', value: data.commentCount + data.messageCount, sub: `评论 ${data.commentCount} · 留言 ${data.messageCount}`, icon: MessageSquare }
  ];

  const redisHealthy = data.redisStatus === 'PONG';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">控制台概览</h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">数据实时来自华为云 MySQL (my_blog) 与 Redis (db 2)</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              redisHealthy ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            云端 Redis db2: {data.redisStatus}
          </span>
          <Link
            to="/articles/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          >
            <PenSquare className="h-3.5 w-3.5" /> 写新文章
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span>{c.label}</span>
                <Icon className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold">{c.value}</div>
              <div className="mt-1.5 text-[11px] text-[var(--muted)]">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Recent Articles */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">最近更新的文章</h2>
            <Link to="/articles" className="text-xs text-[var(--accent)] hover:underline">
              全部文章 →
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {data.recentArticles.map((art) => (
              <div key={art.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="min-w-0">
                  <Link to={`/articles/${art.id}/edit`} className="block truncate font-semibold hover:text-[var(--accent)]">
                    {art.title}
                  </Link>
                  <div className="mt-1 text-[11px] text-[var(--muted)]">
                    {art.categoryName || '未分类'} · 阅读 {art.viewsCount} · 点赞 {art.likesCount}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    art.status === 'PUBLISHED'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 text-amber-600'
                  }`}
                >
                  {art.status === 'PUBLISHED' ? '已发布' : '草稿'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Comments */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">最新评论动态</h2>
            <Link to="/interactions" className="text-xs text-[var(--accent)] hover:underline">
              评论审核 →
            </Link>
          </div>
          {data.recentComments.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--muted)]">暂无评论</div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {data.recentComments.map((c) => (
                <div key={c.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{c.nickname}</span>
                    <span className="text-[11px] text-[var(--muted)]">{c.createdAt}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[var(--muted)]">{c.content}</p>
                  <div className="mt-1 text-[11px] text-[var(--accent)]">《{c.articleTitle}》</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {data.trashArticles > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Trash2 className="h-4 w-4" /> 回收站当前有 {data.trashArticles} 篇文章，可随时恢复或彻底清理。
          </span>
          <Link to="/articles?status=TRASH" className="font-semibold text-[var(--accent)] hover:underline">
            前往回收站
          </Link>
        </div>
      )}
    </div>
  );
}
