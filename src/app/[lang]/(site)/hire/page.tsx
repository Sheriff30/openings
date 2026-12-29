import type { Metadata } from 'next';
import Link from 'next/link';

import { openDemo } from '@/actions/board';
import { HiddenFields } from '@/components/auth-heading';
import { range } from '@/lib/jobs';
import { to } from '@/lib/lang';
import { getJobs, getMailbox } from '@/server/board';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';
import { buttonLook, SubmitButton } from '@/ui';

type Props = { params: Promise<{ lang: string }> };
const PROMISES = ['number', 'range', 'answer'];

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/hire', title: t('nav.hire'), description: t('hire.text') });
};

export default async function HirePage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [jobs, mailbox] = await Promise.all([getJobs(lang), getMailbox()]);
  const mine = jobs.filter(({ isMine }) => isMine);
  if (mine.length)
    return (
      <div className="mx-auto max-w-4xl px-4 pt-10 pb-24 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-4xl">{t('hire.desk')}</h1>
          <Link href={to(lang, '/hire/new')} className={buttonLook({ size: 'lg' })}>
            {t('hire.post')}
          </Link>
        </div>
        <ul className="mt-6 border-t-4 border-fg">
          {mine.map((job) => {
            const people = mailbox.filter(({ job_id: id }) => id === job.id);
            return (
              <li key={job.id} className="border-b border-fg/25">
                <Link
                  href={to(lang, `/hire/${job.slug}`)}
                  className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-sm py-5 focus-ring hover:bg-surface"
                >
                  <span className="grow">
                    <bdi className="block text-xl font-bold">{job.title}</bdi>
                    <span className="text-md text-fg-muted">
                      {range(job)}, {formats.date(job.postedOn, 'day')}
                    </span>
                  </span>
                  <span className="text-md">{t('hire.people', { count: people.length })}</span>
                  <span className="text-md font-semibold text-accent">
                    {t('hire.waiting', { count: people.filter(({ status }) => status === 'new').length })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-fg-muted">{t('hire.sample')}</p>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-16">
      <h1 className="max-w-4xl font-display text-4xl leading-[0.98] text-balance sm:text-6xl rtl:leading-tight">
        {t('hire.heading')}
      </h1>
      <p className="mt-6 max-w-xl text-xl">{t('hire.text')}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={to(lang, '/hire/new')} className={buttonLook({ size: 'lg' })}>
          {t('hire.post')}
        </Link>
        <form action={openDemo}>
          <HiddenFields lang={lang} />
          <SubmitButton variant="outline" size="lg">
            {t('hire.demo')}
          </SubmitButton>
        </form>
      </div>
      <dl className="mt-16 grid gap-8 border-t-4 border-fg pt-8 md:grid-cols-3">
        {PROMISES.map((promise) => (
          <div key={promise}>
            <dt className="font-display text-xl">{t(`hire.rules.${promise}.title`)}</dt>
            <dd className="mt-2 text-lg text-fg-muted">{t(`hire.rules.${promise}.text`)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
