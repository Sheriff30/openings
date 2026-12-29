import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusPicker, TakeDown } from '@/components/hire-forms';
import { pick, range, STATUSES } from '@/lib/jobs';
import { to } from '@/lib/lang';
import { getApplicants, getJobs } from '@/server/board';
import { metadataOf } from '@/server/metadata';
import { requireUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { Empty } from '@/ui';

type Props = { params: Promise<{ lang: string; slug: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/hire', title: t('hire.desk'), isPrivate: true });
};

export default async function ApplicantsPage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const { slug } = await params;
  await requireUser(lang, `/hire/${slug}`);
  const job = (await getJobs(lang)).find((each) => each.isMine && each.slug === slug);
  if (!job) notFound();
  const people = await getApplicants(job.id);
  const now = new Date().getTime();
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10 pb-24 sm:px-6">
      <Link
        href={to(lang, '/hire')}
        className="rounded-sm text-md text-fg-muted underline-offset-4 focus-ring hover:underline"
      >
        {t('hire.desk')}
      </Link>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-balance">
            <bdi>{job.title}</bdi>
          </h1>
          <p className="mt-1 text-lg text-fg-muted">
            {range(job)}, <bdi>{job.city}</bdi>
          </p>
        </div>
        <TakeDown job={job.id} />
      </div>
      {people.length ? (
        <ul className="mt-8 border-t-4 border-fg">
          {people.map((person) => (
            <li key={person.id} className="flex flex-col gap-3 border-b border-fg/25 py-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">
                  <bdi>{person.name}</bdi>
                </h2>
                <StatusPicker id={person.id} name={person.name} status={pick(person.status, STATUSES, 'new')} />
              </div>
              <p className="max-w-prose text-lg text-pretty whitespace-pre-line">
                <bdi>{person.note}</bdi>
              </p>
              <p className="flex flex-wrap gap-x-5 gap-y-1 text-md text-fg-muted">
                <a
                  href={`mailto:${person.email}`}
                  className="rounded-sm underline underline-offset-4 focus-ring hover:text-fg"
                >
                  {person.email}
                </a>
                {person.link && (
                  <a
                    href={person.link}
                    rel="nofollow noreferrer"
                    target="_blank"
                    className="rounded-sm underline underline-offset-4 focus-ring hover:text-fg"
                  >
                    {t('hire.work')}
                  </a>
                )}
                <span>{formats.ago(person.sent_at, now)}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty isInside title={t('hire.nobody')} text={t('hire.nobodyText')} />
      )}
    </div>
  );
}
