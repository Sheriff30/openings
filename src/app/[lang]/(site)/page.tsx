import type { Metadata } from 'next';

import { JobBoard } from '@/components/job-board';
import { readFilter } from '@/lib/jobs';
import { getJobs } from '@/server/board';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/', title: t('home.title'), description: t('site.description') });
};

export default async function HomePage({ params, searchParams }: Props) {
  const { lang, t } = await languageOf(params);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-16">
      <div className="mb-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
        <h1 className="font-display text-4xl leading-[0.98] text-balance sm:text-6xl lg:text-7xl rtl:leading-tight">
          {t('home.title')}
        </h1>
        <p className="text-lg">{t('home.text')}</p>
      </div>
      <JobBoard jobs={await getJobs(lang)} given={readFilter(await searchParams)} />
    </div>
  );
}
