import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/adminApi';

export function NoticesFriendsPage() {
  const queryClient = useQueryClient();
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkDesc, setLinkDesc] = useState('');

  const { data: notices = [] } = useQuery({ queryKey: ['admin-notices'], queryFn: () => adminApi.listNotices() });
  const { data: links = [] } = useQuery({ queryKey: ['admin-links'], queryFn: () => adminApi.listFriendLinks() });

  const createNotice = useMutation({
    mutationFn: () => adminApi.createNotice({ title: noticeTitle.trim(), content: noticeContent.trim(), isActive: true }),
    onSuccess: () => {
      setNoticeTitle('');
      setNoticeContent('');
      queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
    }
  });

  const toggleNotice = useMutation({
    mutationFn: (n: { id: number; title: string; content: string; isActive: boolean; sortOrder: number }) =>
      adminApi.updateNotice(n.id, { title: n.title, content: n.content, isActive: !n.isActive, sortOrder: n.sortOrder }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-notices'] })
  });

  const deleteNotice = useMutation({
    mutationFn: (id: number) => adminApi.deleteNotice(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-notices'] })
  });

  const createLink = useMutation({
    mutationFn: () =>
      adminApi.createFriendLink({ name: linkName.trim(), url: linkUrl.trim(), description: linkDesc.trim() || undefined }),
    onSuccess: () => {
      setLinkName('');
      setLinkUrl('');
      setLinkDesc('');
      queryClient.invalidateQueries({ queryKey: ['admin-links'] });
    }
  });

  const deleteLink = useMutation({
    mutationFn: (id: number) => adminApi.deleteFriendLink(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-links'] })
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">公告与友链管理</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Notices */}
        <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-bold">站点公告 ({notices.length})</h2>
          <div className="space-y-2">
            <input
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="公告标题"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
            />
            <textarea
              rows={2}
              value={noticeContent}
              onChange={(e) => setNoticeContent(e.target.value)}
              placeholder="公告内容"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => noticeTitle.trim() && noticeContent.trim() && createNotice.mutate()}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 发布公告
            </button>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {notices.map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="font-semibold">{n.title}</div>
                  <p className="mt-1 text-[var(--muted)]">{n.content}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleNotice.mutate(n)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      n.isActive ? 'bg-emerald-500/10 text-emerald-600' : 'bg-[var(--subtle)] text-[var(--muted)]'
                    }`}
                  >
                    {n.isActive ? '展示中' : '已隐藏'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotice.mutate(n.id)}
                    className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Friend Links */}
        <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-bold">友情链接 ({links.length})</h2>
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="站点名称"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
              />
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>
            <input
              value={linkDesc}
              onChange={(e) => setLinkDesc(e.target.value)}
              placeholder="站点简介（可选）"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => linkName.trim() && linkUrl.trim() && createLink.mutate()}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 添加友链
            </button>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {links.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold">{l.name}</div>
                  <div className="truncate font-mono text-[11px] text-[var(--muted)]">{l.url}</div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteLink.mutate(l.id)}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
