import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { renderMarkdownSync } from '@myblog/markdown';
import { adminApi } from '../lib/adminApi';

const META_FIELDS = [
  { key: 'site_title', label: '站点名称' },
  { key: 'site_subtitle', label: '首页主标语' },
  { key: 'site_description', label: 'SEO 站点描述' },
  { key: 'author_name', label: '博主昵称' },
  { key: 'author_avatar', label: '博主头像 URL（默认 /avatar.jpg）' },
  { key: 'author_role', label: '博主头衔' },
  { key: 'author_bio', label: '博主简介' },
  { key: 'github_url', label: 'GitHub 链接' },
  { key: 'email', label: '联系邮箱' },
  { key: 'site_start_date', label: '建站日期 (YYYY-MM-DD)' },
  { key: 'icp_record', label: '备案号（可选）' }
];

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const [tip, setTip] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings()
  });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const previewHtml = useMemo(() => renderMarkdownSync(form.about_md || '').html, [form.about_md]);

  const mutation = useMutation({
    mutationFn: () => adminApi.updateSettings(form),
    onSuccess: () => {
      setTip('已保存至华为云 MySQL 并刷新云端 Redis 缓存！');
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      setTimeout(() => setTip(''), 3000);
    },
    onError: (e: Error) => setTip(e.message || '保存失败')
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">站点与「关于我」设置</h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            持久化写入 MySQL `blog_site_setting` 并自动清理云端 Redis 缓存（Cache-Aside）
          </p>
        </div>
        <div className="flex items-center gap-3">
          {tip && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{tip}</span>}
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> {mutation.isPending ? '保存中...' : '保存全部设置'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 md:grid-cols-2">
        {META_FIELDS.map((f) => (
          <label key={f.key} className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--muted)]">{f.label}</span>
            <input
              value={form[f.key] || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </label>
        ))}
      </div>

      <div className="grid min-h-[380px] grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
            「关于我」Markdown 正文
          </div>
          <textarea
            value={form.about_md || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, about_md: e.target.value }))}
            className="min-h-[340px] flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-relaxed outline-none"
          />
        </div>
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
            实时预览
          </div>
          <div
            className="md-preview max-h-[380px] flex-1 overflow-y-auto p-5 text-sm"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      </div>
    </div>
  );
}
