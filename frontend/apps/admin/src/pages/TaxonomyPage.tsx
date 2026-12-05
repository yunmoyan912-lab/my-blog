import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../lib/adminApi';

export function TaxonomyPage() {
  const queryClient = useQueryClient();
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#6366F1');
  const [errMsg, setErrMsg] = useState('');

  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: () => adminApi.listCategories() });
  const { data: tags = [] } = useQuery({ queryKey: ['admin-tags'], queryFn: () => adminApi.listTags() });

  const createCat = useMutation({
    mutationFn: () => adminApi.createCategory({ name: catName.trim(), description: catDesc.trim() || undefined }),
    onSuccess: () => {
      setCatName('');
      setCatDesc('');
      setErrMsg('');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: (e: Error) => setErrMsg(e.message)
  });

  const deleteCat = useMutation({
    mutationFn: (id: number) => adminApi.deleteCategory(id),
    onSuccess: () => {
      setErrMsg('');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: (e: Error) => setErrMsg(e.message)
  });

  const createTag = useMutation({
    mutationFn: () => adminApi.createTag({ name: tagName.trim(), color: tagColor }),
    onSuccess: () => {
      setTagName('');
      setErrMsg('');
      queryClient.invalidateQueries({ queryKey: ['admin-tags'] });
    },
    onError: (e: Error) => setErrMsg(e.message)
  });

  const deleteTag = useMutation({
    mutationFn: (id: number) => adminApi.deleteTag(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tags'] })
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">分类与标签管理</h1>
      {errMsg && <div className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-xs text-rose-500">{errMsg}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Categories */}
        <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-bold">文章分类 ({categories.length})</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="分类名称"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
            />
            <input
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="简介（可选）"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => catName.trim() && createCat.mutate()}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 添加
            </button>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <span className="font-semibold">{c.name}</span>
                  <span className="ml-2 font-mono text-[11px] text-[var(--muted)]">/{c.slug}</span>
                  <span className="ml-2 rounded-full bg-[var(--subtle)] px-2 py-0.5 text-[11px]">{c.articleCount} 篇</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCat.mutate(c.id)}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                  title="删除分类（有文章时受保护拦截）"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Tags */}
        <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-bold">文章标签 ({tags.length})</h2>
          <div className="flex gap-2">
            <input
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="标签名称"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
            />
            <input
              type="color"
              value={tagColor}
              onChange={(e) => setTagColor(e.target.value)}
              className="h-9 w-11 cursor-pointer rounded-xl border border-[var(--border)] bg-transparent p-1"
            />
            <button
              type="button"
              onClick={() => tagName.trim() && createTag.mutate()}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 添加
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <div
                key={t.id}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] py-1 pl-3 pr-2 text-xs"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                <span className="font-medium">{t.name}</span>
                <span className="text-[11px] text-[var(--muted)]">{t.articleCount}</span>
                <button
                  type="button"
                  onClick={() => deleteTag.mutate(t.id)}
                  className="rounded-full p-0.5 text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
