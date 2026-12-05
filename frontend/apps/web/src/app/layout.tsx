import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';
import { Sidebar } from '@/components/Sidebar';
import { Footer } from '@/components/Footer';
import { getServerPublicApi } from '@/lib/api';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const overview = await getServerPublicApi().getOverview({ cache: 'no-store' });
    const title = overview.settings.site_title || 'yunmo.Notes';
    const description = overview.settings.site_description || '现代全栈个人技术博客';
    return {
      title: {
        default: title,
        template: `%s · ${title}`
      },
      description
    };
  } catch {
    return {
      title: 'yunmo.Notes',
      description: '现代全栈个人技术博客'
    };
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const api = getServerPublicApi();
  const [overview, categories, tags] = await Promise.all([
    api.getOverview({ cache: 'no-store' }).catch(() => null),
    api.listCategories({ cache: 'no-store' }).catch(() => []),
    api.listTags({ cache: 'no-store' }).catch(() => [])
  ]);

  const siteTitle = overview?.settings?.site_title || 'yunmo.Notes';
  const siteSubtitle = overview?.settings?.site_subtitle || '在复杂系统里，寻找克制而清晰的设计';

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('myblog-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}var h=localStorage.getItem('myblog-hue');if(h!==null&&!isNaN(Number(h))){document.documentElement.style.setProperty('--hue',h)}}catch(e){}})()`
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          {/* Floating Glass Navbar over Banner */}
          <Navbar siteTitle={siteTitle} />

          {/* Fuwari Signature Scenic Anime Hero Banner */}
          <div className="relative h-[34vh] min-h-[250px] max-h-[400px] w-full overflow-hidden">
            <img
              src="/banner.jpg"
              alt="Site Banner"
              className="h-full w-full object-cover object-center"
            />
            {/* Soft Atmospheric Scrim + Smooth Fade into Page Background */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-[var(--page-bg)]" />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 pb-8 pt-12 text-center text-white drop-shadow">
              <div className="text-3xl font-extrabold tracking-tight sm:text-4xl">{siteTitle}</div>
              <p className="mt-2 max-w-xl text-xs font-medium text-white/90 sm:text-sm">
                {siteSubtitle}
              </p>
            </div>
          </div>

          {/* Fuwari Overlapping 2-Column Main Container */}
          <div className="relative z-10 mx-auto -mt-14 max-w-[1200px] px-3 pb-10 sm:px-4">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
              {/* Left Sidebar (Profile + Notice + Categories + Tags) */}
              <div className="order-2 lg:order-1">
                <Sidebar overview={overview} categories={categories} tags={tags} />
              </div>

              {/* Right Main Content Column */}
              <div className="order-1 min-w-0 flex-1 lg:order-2">
                <main>{children}</main>
                <Footer overview={overview} />
              </div>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
