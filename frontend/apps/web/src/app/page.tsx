import { getServerPublicApi } from '@/lib/api';
import { ArticleFeedClient } from '@/components/ArticleFeedClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const api = getServerPublicApi();
  const [articlesPage, categories] = await Promise.all([
    api.listArticles({ page: 1, size: 10 }, { cache: 'no-store' }),
    api.listCategories({ cache: 'no-store' })
  ]);

  return <ArticleFeedClient initialPage={articlesPage} categories={categories} />;
}
