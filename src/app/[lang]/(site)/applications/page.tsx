import type { Metadata } from 'next';
import Link from 'next/link';
import { Send } from 'lucide-react';

import { Withdraw } from '@/components/apply-form';
import { pick, range, STATUSES } from '@/lib/jobs';
import { to } from '@/lib/lang';
import { getApplications, getJobs, getSaved } from '@/server/board';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';
import { buttonLook, Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/applications', title: t('applications.title'), isPrivate: true });
};

export default async function ApplicationsPage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [sent, saved, jobs] = await Promise.all([getApplications(), getSaved(), getJobs(lang)]);
  const kept = jobs.filter(({ id }) => saved.includes(id));
  if (!sent.length && !kept.length)
    return (
      <Empty icon={<Send />} title={t('applications.empty')} text={t('applications.emptyText')} className="py-28">
        <Link href={to(lang, '/')} className={buttonLook({ size: 'lg' })}>
          {t('applications.look')}
        </Link>
      </Empty>
    );
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-14 px-4 pt-10 pb-24 sm:px-6">
      <section>
        <h1 className="font-display text-4xl">{t('applications.title')}</h1>
        {!sent.length && <p className="mt-4 text-lg text-fg-muted">{t('applications.none')}</p>}
        <ul className="mt-6 border-t-4 border-fg empty:hidden">
          {sent.map((application) => {
            const job = jobs.find(({ id }) => id === application.job_id);
            return (
              job && (
                <li
                  key={application.id}
                  className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-fg/25 py-5"
                >
                  <Link href={to(lang, `/jobs/${job.slug}`)} className="min-w-0 grow rounded-sm focus-ring">
                    <span className="block text-xl font-bold">{job.title}</span>
                    <span className="text-md text-fg-muted">
                      <bdi>{job.company}</bdi>, {range(job)}
                    </span>
                  </Link>
                  <p className="text-md">
                    <span className="font-semibold text-accent">
                      {t(`sent.${pick(application.status, STATUSES, 'new')}`)}
                    </span>
                    <span className="block text-fg-muted">{formats.date(application.sent_at, 'day')}</span>
                  </p>
                  <Withdraw id={application.id} title={job.title} />
                </li>
              )
            );
          })}
        </ul>
      </section>
      {kept.length > 0 && (
        <section>
          <h2 className="font-display text-2xl">{t('applications.saved')}</h2>
          <ul className="mt-4 border-t-2 border-fg">
            {kept.map((job) => (
              <li key={job.id} className="border-b border-fg/25">
                <Link
                  href={to(lang, `/jobs/${job.slug}`)}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 rounded-sm py-4 focus-ring hover:bg-surface"
                >
                  <span className="text-lg font-semibold">{job.title}</span>
                  <span className="font-display text-xl tabular-nums">{range(job)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
