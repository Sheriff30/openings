import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ApplyForm, SaveJob } from '@/components/apply-form';
import { type Job, range, RULER, share } from '@/lib/jobs';
import { to } from '@/lib/lang';
import { getApplications, getJobs, getSaved } from '@/server/board';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { Alert } from '@/ui';

type Props = { params: Promise<{ lang: string; slug: string }> };

const findJob = async (params: Props['params']) => {
  const language = await languageOf(params);
  const { slug } = await params;
  const jobs = await getJobs(language.lang);
  const job = jobs.find((each) => each.slug === slug);
  if (!job) notFound();
  return { ...language, jobs, job };
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, job } = await findJob(params);
  return metadataOf({
    lang,
    path: `/jobs/${job.slug}`,
    title: `${range(job)} ${job.title}, ${job.company}`,
    description: job.about,
    isPrivate: job.isMine,
  });
};

export default async function JobPage({ params }: Props) {
  const { lang, t, formats, jobs, job } = await findJob(params);
  const [user, sent, saved] = await Promise.all([getUser(), getApplications(), getSaved()]);
  const like = jobs.filter(({ field }) => field === job.field).sort((a, b) => b.payTo - a.payTo);
  const mine = sent.find(({ job_id: id }) => id === job.id);
  const posting = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.about,
    datePosted: job.postedOn,
    hiringOrganization: { '@type': 'Organization', name: job.company },
    jobLocation: { '@type': 'Place', address: job.city },
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: 'USD',
      value: {
        '@type': 'QuantitativeValue',
        minValue: job.payFrom * 1000,
        maxValue: job.payTo * 1000,
        unitText: 'YEAR',
      },
    },
  };
  const facts: [string, string][] = [
    ['job.where', `${job.city}, ${t(`place.${job.place}`)}`],
    ['job.hours', t('job.hoursText', { count: job.hours })],
    [
      'job.hourly',
      `\u2066$${Math.round((job.payFrom * 1000) / 52 / job.hours)}–${Math.round((job.payTo * 1000) / 52 / job.hours)}\u2069`,
    ],
    ['job.posted', formats.date(job.postedOn, 'day')],
  ];
  return (
    <article className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      {!job.isMine && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(posting).replaceAll('<', '\\u003c') }}
        />
      )}
      <p className="font-display text-5xl leading-none tabular-nums sm:text-[8rem]">{range(job)}</p>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-balance sm:text-4xl">{job.title}</h1>
          <p className="mt-1 text-xl text-fg-muted">
            <bdi>{job.company}</bdi>
          </p>
        </div>
        {!job.isMine && <SaveJob job={job.id} isSaved={saved.includes(job.id)} />}
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y-2 border-fg py-5 lg:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-fg-muted">{t(label)}</dt>
            <dd className="text-lg font-semibold">
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-10">
          <p className="max-w-prose text-xl leading-relaxed text-pretty whitespace-pre-line">
            <bdi>{job.about}</bdi>
          </p>
          {job.duties.length > 0 && (
            <section>
              <h2 className="font-display text-xl">{t('job.duties')}</h2>
              <ul className="mt-3 flex flex-col gap-2 text-lg">
                {job.duties.map((duty) => (
                  <li key={duty} className="border-s-4 border-accent ps-4">
                    {duty}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section id="apply" className="border-t-2 border-fg pt-8">
            <h2 className="mb-5 font-display text-2xl">{t('apply.title')}</h2>
            {job.isMine ? (
              <Alert>
                {t('job.yours')}{' '}
                <Link href={to(lang, `/hire/${job.slug}`)} className="font-semibold underline underline-offset-4">
                  {t('job.toDesk')}
                </Link>
              </Alert>
            ) : mine ? (
              <Alert tone="success">
                {t('apply.sent', { date: formats.date(mine.sent_at) })}{' '}
                <Link href={to(lang, '/applications')} className="font-semibold underline underline-offset-4">
                  {t('nav.applications')}
                </Link>
              </Alert>
            ) : (
              <ApplyForm job={job.id} name={user?.name ?? ''} email={user?.email ?? ''} />
            )}
          </section>
        </div>
        <Comparison jobs={like} job={job} title={t('job.compare', { field: t(`field.${job.field}`) })} lang={lang} />
      </div>
    </article>
  );
}

/** The pay of this job next to the others of its kind. */
const Comparison = ({ jobs, job, title, lang }: { jobs: Job[]; job: Job; title: string; lang: 'en' | 'ar' }) => (
  <aside className="h-fit rounded-lg bg-surface p-6">
    <h2 className="font-display text-xl text-balance">{title}</h2>
    <ul className="mt-5 flex flex-col gap-4">
      {jobs.map((each) => (
        <li key={each.id}>
          <Link
            href={to(lang, `/jobs/${each.slug}`)}
            aria-current={each.id === job.id ? 'page' : undefined}
            className="block rounded-sm focus-ring"
          >
            <span className="flex justify-between gap-3 text-md">
              <span className={each.id === job.id ? 'font-bold' : undefined}>{each.title}</span>
              <span className="shrink-0 tabular-nums">{range(each)}</span>
            </span>
            <span aria-hidden="true" className="relative mt-1.5 block h-2.5 bg-border" dir="ltr">
              <span
                className={each.id === job.id ? 'absolute inset-y-0 bg-accent' : 'absolute inset-y-0 bg-fg-muted'}
                style={{ left: `${share(each.payFrom)}%`, width: `${share(each.payTo) - share(each.payFrom)}%` }}
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
    <p aria-hidden="true" className="mt-3 flex justify-between text-sm text-fg-muted" dir="ltr">
      <span>${RULER.from}k</span>
      <span>${RULER.to}k</span>
    </p>
  </aside>
);
