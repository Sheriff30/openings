import type { Lang } from './lang';

export const FIELDS = ['build', 'design', 'care', 'kitchen', 'numbers', 'outside'] as const;
export type Field = (typeof FIELDS)[number];
export const PLACES = ['office', 'mixed', 'remote'] as const;
export type Place = (typeof PLACES)[number];
export const STATUSES = ['new', 'talking', 'offer', 'no'] as const;
export type Status = (typeof STATUSES)[number];

/** A job, in the page's language where there is one. Pay is a year, in thousands. */
export type Job = {
  id: string;
  slug: string;
  company: string;
  title: string;
  field: Field;
  city: string;
  place: Place;
  payFrom: number;
  payTo: number;
  hours: number;
  about: string;
  duties: string[];
  postedOn: string;
  isMine: boolean;
};

/** The ruler goes from 20 to 150 thousand, a step for every ten. */
export const RULER = { from: 20, to: 150, step: 10 };
export const share = (pay: number) => Math.min(100, Math.max(0, ((pay - RULER.from) / (RULER.to - RULER.from)) * 100));
/** How many jobs could pay each amount: the shape over the ruler. */
export const heights = (jobs: Pick<Job, 'payFrom' | 'payTo'>[]) =>
  Array.from({ length: (RULER.to - RULER.from) / RULER.step }, (_, index) => {
    const from = RULER.from + index * RULER.step;
    return jobs.filter(({ payFrom, payTo }) => payTo > from && payFrom < from + RULER.step).length;
  });

/** Money is meant to be read at a glance: $62–78k. Kept together in a line that reads from the right. */
export const range = ({ payFrom, payTo }: Pick<Job, 'payFrom' | 'payTo'>) => `\u2066$${payFrom}–${payTo}k\u2069`;

export type Filter = { least: number; fields: Field[]; places: Place[]; q: string };
type Params = Record<string, string | string[] | undefined>;
const some = <T extends string>(value: string | string[] | undefined, of: readonly T[]) => {
  const asked = typeof value === 'string' ? value.split(',') : [];
  return of.filter((each) => asked.includes(each));
};
export const readFilter = ({ least, field, place, q }: Params): Filter => ({
  least: Math.min(RULER.to, Math.max(RULER.from, Math.round(Number(least) || RULER.from))),
  fields: some(field, FIELDS),
  places: some(place, PLACES),
  q: typeof q === 'string' ? q.slice(0, 60) : '',
});
export const filterQuery = ({ least, fields, places, q }: Filter) => {
  const params = new URLSearchParams({
    ...(least > RULER.from && { least: String(least) }),
    ...(fields.length && { field: fields.join(',') }),
    ...(places.length && { place: places.join(',') }),
    ...(q && { q }),
  }).toString();
  return params && `?${params}`;
};
/** The jobs that fit, the best paid first. "At least" is about the top of the range: it can be reached. */
export const findJobs = (jobs: Job[], { least, fields, places, q }: Filter) => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return jobs
    .filter(
      (job) =>
        job.payTo >= least &&
        (!fields.length || fields.includes(job.field)) &&
        (!places.length || places.includes(job.place)) &&
        words.every((word) => `${job.title} ${job.company} ${job.city}`.toLowerCase().includes(word)),
    )
    .sort((a, b) => b.payTo - a.payTo || a.title.localeCompare(b.title));
};

export const pick = <T extends string>(value: string, of: readonly T[], fallback: T) =>
  of.find((each) => each === value) ?? fallback;
export const inLang = <T extends { en: string; ar: string }>(list: T[], lang: Lang) => list.map((each) => each[lang]);
