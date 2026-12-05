import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Send } from 'lucide-react';
import { renderMarkdownSync } from '@myblog/markdown';
import type { ArticleUpsertPayload } from '@myblog/api-client';
import { adminApi } from '../lib/adminApi';

const DRAFT_CACHE_KEY = 'myblog_editor_new_draft';

export function ArticleEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const articleId = id ? Number(id) : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [summary, setSummary] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [contentMd, setContentMd] = useState('## 标题\n\n在这里开始写作...');
  const [isPinned, setIsPinned] = useState(false);
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [message, setMessage] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminApi.listCategories()
  });
  const { data: tags = [] } = useQuery({
    queryKey: ['admin-tags'],
    queryFn: () => adminApi.listTags()
  });
  const { data: existing } = useQuery({
    queryKey: ['admin-article-detail', articleId],
    queryFn: () => adminApi.getArticle(articleId!),
    enabled: Boolean(articleId)
  });

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setSlug(existing.slug);
      setCategoryId(existing.categoryId ? String(existing.categoryId) : '');
      setSummary(existing.summary || '');
      setCoverUrl(existing.coverUrl || '');
      setContentMd(existing.contentMd);
      setIsPinned(existing.isPinned);
      setTagIds(existing.tags.map((t) => t.id));
    } else if (!isEdit) {
      try {
        const cached = localStorage.getItem(DRAFT_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as { title?: string; contentMd?: string; summary?: string };
          if (parsed.title) setTitle(parsed.title);
          if (parsed.contentMd) setContentMd(parsed.contentMd);
          if (parsed.summary) setSummary(parsed.summary);
        }
      } catch {
        // ignore
      }
    }
  }, [existing, isEdit]);

  // 新建文章本地草稿防丢自动暂存
  useEffect(() => {
    if (isEdit) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_CACHE_KEY, JSON.stringify({ title, contentMd, summary }));
      } catch {
        // ignore
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [isEdit, title, contentMd, summary]);

  const previewHtml = useMemo(() => renderMarkdownSync(contentMd).html, [contentMd]);

  const saveMutation = useMutation({
    mutationFn: (status: 'DRAFT' | 'PUBLISHED') => {
      const payload: ArticleUpsertPayload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        categoryId: categoryId ? Number(categoryId) : null,
        summary: summary.trim() || undefined,
        coverUrl: coverUrl.trim() || undefined,
        contentMd,
        status,
        isPinned,
        tagIds
      };
      return articleId ? adminApi.updateArticle(articleId, payload) : adminApi.createArticle(payload);
    },
    onSuccess: () => {
      if (!isEdit) localStorage.removeItem(DRAFT_CACHE_KEY);
      queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate('/articles');
    },
    onError: (err: Error) => {
      setMessage(err.message || '保存失败');
    }
  });

  const handleSave = (status: 'DRAFT' | 'PUBLISHED') => {
    if (!title.trim() || !contentMd.trim()) {
      setMessage('标题和正文不能为空');
      return;
    }
    setMessage('');
    saveMutation.mutate(status);
  };

  const toggleTag = (tid: number) => {
    setTagIds((prev) => (prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/articles')}
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-bold">{isEdit ? '编辑文章' : '写新文章'}</h1>
        </div>
        <div className="flex items-center gap-2">
          {message && <span className="text-xs text-rose-500">{message}</span>}
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => handleSave('DRAFT')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--accent)]"
          >
            <Save className="h-3.5 w-3.5" /> 存为草稿
          </button>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => handleSave('PUBLISHED')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> 发布文章
          </button>
        </div>
      </div>

      {/* Meta Form */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-12">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="文章标题 *"
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm font-semibold outline-none focus:border-[var(--accent)] md:col-span-6"
        />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="自定义 URL Slug（留空自动生成）"
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 font-mono text-xs outline-none focus:border-[var(--accent)] md:col-span-3"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)] md:col-span-3"
        >
          <option value="">选择分类（可选）</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="文章摘要（留空将自动从正文提取前 160 字）"
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent)] md:col-span-7"
        />
        <input
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          placeholder="封面图 URL（可选）"
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent)] md:col-span-3"
        />
        <label className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs md:col-span-2">
          <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
          置顶文章
        </label>

        {/* Tag chips */}
        <div className="flex flex-wrap items-center gap-1.5 md:col-span-12">
          <span className="mr-1 text-xs text-[var(--muted)]">标签：</span>
          {tags.map((t) => {
            const active = tagIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTag(t.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'border border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                # {t.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual-Pane Live Markdown Editor */}
      <div className="grid min-h-[540px] grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
            Markdown 源码
          </div>
          <textarea
            value={contentMd}
            onChange={(e) => setContentMd(e.target.value)}
            className="min-h-[500px] flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-relaxed outline-none"
          />
        </div>
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
            实时预览（XSS 安全净化）
          </div>
          <div
            className="md-preview max-h-[540px] flex-1 overflow-y-auto p-5 text-sm"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      </div>
    </div>
  );
}
