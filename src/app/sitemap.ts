import type { MetadataRoute } from 'next';

import { LANGS, to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { getJobs } from '@/server/board';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const jobs = (await getJobs('en')).filter(({ isMine }) => !isMine);
  const paths = ['/', '/hire', ...jobs.map(({ slug }) => `/jobs/${slug}`)];
  return paths.flatMap((path) =>
    LANGS.map((lang) => ({
      url: SITE_URL + to(lang, path),
      alternates: { languages: Object.fromEntries(LANGS.map((each) => [each, SITE_URL + to(each, path)])) },
    })),
  );
}
