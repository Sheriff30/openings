import type { Metadata } from 'next';

import { PostForm } from '@/components/hire-forms';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/hire/new', title: t('hire.post'), isPrivate: true });
};

export default async function NewJobPage({ params }: Props) {
  const { t } = await languageOf(params);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="font-display text-4xl">{t('hire.post')}</h1>
      <p className="mt-2 mb-8 text-lg text-fg-muted">{t('hire.sample')}</p>
      <PostForm />
    </div>
  );
}
