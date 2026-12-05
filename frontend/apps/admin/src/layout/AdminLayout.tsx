import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  Settings,
  Sun
} from 'lucide-react';
import { adminApi, tokenStorage } from '../lib/adminApi';

const MENU = [
  { to: '/dashboard', label: '仪表盘', icon: LayoutDashboard },
  { to: '/articles', label: '文章管理', icon: FileText },
  { to: '/articles/new', label: '写文章', icon: PenSquare },
  { to: '/taxonomy', label: '分类与标签', icon: FolderTree },
  { to: '/interactions', label: '评论与留言', icon: MessageSquare },
  { to: '/operations', label: '公告与友链', icon: Bell },
  { to: '/settings', label: '站点与关于', icon: Settings }
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const user = tokenStorage.getUser();
  const webUrl = import.meta.env.VITE_WEB_URL || 'http://localhost:3000';

  useEffect(() => {
    const stored = localStorage.getItem('myblog_admin_theme');
    const isDark = stored === 'dark';
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem('myblog_admin_theme', next ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  };

  const handleLogout = async () => {
    try {
      await adminApi.logout(tokenStorage.getRefreshToken());
    } catch {
      // ignore network error on logout
    } finally {
      tokenStorage.clear();
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Collapsible Sidebar */}
      <aside
        className={`flex shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 ${
          collapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="flex h-15 items-center justify-between border-b border-[var(--border)] px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-bold text-white">
              M
            </span>
            {!collapsed && <span className="truncate text-sm font-bold">my-blog Admin</span>}
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {MENU.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/articles'}
                title={item.label}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-2.5">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-rose-500 transition hover:bg-rose-500/10"
            title="退出登录"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>安全退出</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/90 px-5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--subtle)] hover:text-[var(--ink)]"
            title={collapsed ? '展开侧边栏' : '折叠侧边栏'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>

          <div className="flex items-center gap-3">
            <a
              href={webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              查看前台 <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={toggleDark}
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
              title="切换主题"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] py-1 pl-1.5 pr-3 text-xs">
              <img
                src="/avatar.jpg"
                alt={user?.nickname || 'Admin'}
                className="h-6 w-6 rounded-full object-cover"
              />
              <span className="font-medium">{user?.nickname || 'Admin'}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
