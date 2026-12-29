'use client';

import { type CSSProperties, useDeferredValue, useState } from 'react';
import Link from 'next/link';

import { cn } from '@/lib/cn';
import { FIELDS, type Filter, filterQuery, findJobs, heights, type Job, PLACES, range, RULER, share } from '@/lib/jobs';
import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';
import { Button, Empty } from '@/ui';

const toggled = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((each) => each !== item) : [...list, item];
const chip = (isOn: boolean) =>
  cn(
    'cursor-pointer rounded-md border-2 px-3 py-1.5 text-base font-semibold focus-ring transition-colors',
    isOn ? 'border-fg bg-fg text-fg-inverse' : 'border-border-strong text-fg hover:bg-hover',
  );

/** The whole board, filtered as the handle moves. What is chosen stays in the address, to send or to come back to. */
export function JobBoard({ jobs, given }: { jobs: Job[]; given: Filter }) {
  const { t, lang, formats } = useLanguage();
  const [filter, setFilter] = useState(given);
  const found = findJobs(jobs, useDeferredValue(filter));
  const bars = heights(jobs);
  const tallest = Math.max(...bars, 1);
  const change = (next: Partial<Filter>) => {
    const changed = { ...filter, ...next };
    setFilter(changed);
    history.replaceState(null, '', `${location.pathname}${filterQuery(changed)}`);
  };
  const least = `\u2066$${filter.least}k\u2069`;

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-8">
        <div className="ruler" dir="ltr">
          <div aria-hidden="true" className="bars">
            {bars.map((height, index) => (
              <span
                key={index}
                className={RULER.from + (index + 1) * RULER.step <= filter.least ? 'is-off' : undefined}
                style={{ '--h': `${4 + (height / tallest) * 96}%`, '--n': index } as CSSProperties}
              />
            ))}
          </div>
          <input
            type="range"
            min={RULER.from}
            max={RULER.to - 10}
            step={5}
            value={filter.least}
            aria-label={t('board.least')}
            aria-valuetext={least}
            onChange={(event) => change({ least: Number(event.target.value) })}
          />
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <p className="text-xl">
            {t('board.leastText')}{' '}
            <strong className="font-display text-3xl font-normal text-accent tabular-nums sm:text-4xl">{least}</strong>{' '}
            {t('board.aYear')}
          </p>
          <p aria-live="polite" className="text-md text-fg-muted">
            {t('board.count', { count: found.length })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FIELDS.map((field) => (
            <button
              key={field}
              type="button"
              aria-pressed={filter.fields.includes(field)}
              className={chip(filter.fields.includes(field))}
              onClick={() => change({ fields: toggled(filter.fields, field) })}
            >
              {t(`field.${field}`)}
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 w-0.5 bg-border" />
          {PLACES.map((place) => (
            <button
              key={place}
              type="button"
              aria-pressed={filter.places.includes(place)}
              className={chip(filter.places.includes(place))}
              onClick={() => change({ places: toggled(filter.places, place) })}
            >
              {t(`place.${place}`)}
            </button>
          ))}
          <input
            type="search"
            value={filter.q}
            aria-label={t('board.search')}
            placeholder={t('board.search')}
            onChange={(event) => change({ q: event.target.value })}
            className="h-10 min-w-0 rounded-md border-2 focus-ring-input border-border-strong bg-surface px-3 text-base text-fg placeholder:text-fg-muted max-sm:w-full sm:ms-auto sm:w-56"
          />
        </div>
      </div>

      {found.length ? (
        <ul className="border-t-4 border-fg">
          {found.map((job) => (
            <li key={job.id} className="strip border-b border-fg/25">
              <Link
                href={to(lang, `/jobs/${job.slug}`)}
                className="group grid gap-x-8 gap-y-2 rounded-sm py-5 focus-ring transition-[padding,background-color] hover:bg-surface sm:grid-cols-[15rem_minmax(0,1fr)_auto] sm:items-center sm:hover:px-4"
              >
                <span className="flex flex-col gap-2">
                  <span className="font-display text-3xl leading-none tabular-nums">{range(job)}</span>
                  <span aria-hidden="true" className="relative block h-1.5 w-full bg-border" dir="ltr">
                    <span
                      className="absolute inset-y-0 bg-accent"
                      style={{ left: `${share(job.payFrom)}%`, width: `${share(job.payTo) - share(job.payFrom)}%` }}
                    />
                  </span>
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-xl font-bold text-balance">{job.title}</span>
                  <span className="text-md text-fg-muted">
                    <bdi>{job.company}</bdi>, <bdi>{job.city}</bdi>
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-4 text-md text-fg-muted sm:flex-col sm:items-end">
                  <span>{job.isMine ? t('board.yours') : t(`place.${job.place}`)}</span>
                  <span>{formats.date(job.postedOn, 'day')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty isInside title={t('board.none')} text={t('board.noneText')}>
          <Button size="lg" onClick={() => change({ least: RULER.from, fields: [], places: [], q: '' })}>
            {t('board.clear')}
          </Button>
        </Empty>
      )}
    </div>
  );
}
