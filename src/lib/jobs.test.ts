import { describe, expect, it } from 'vitest';

import { filterQuery, findJobs, heights, type Job, range, readFilter, share } from './jobs';

const job: Job = {
  id: '1',
  slug: 'a',
  company: 'Crumb',
  title: 'Baker',
  field: 'kitchen',
  city: 'Cairo',
  place: 'office',
  payFrom: 27,
  payTo: 34,
  hours: 38,
  about: '',
  duties: [],
  postedOn: '2027-01-01',
  isMine: false,
};
const rich: Job = { ...job, id: '2', title: 'Actuary', field: 'numbers', place: 'remote', payFrom: 118, payTo: 142 };
const all = { least: 20, fields: [], places: [], q: '' };

describe('the board', () => {
  it('puts the best paid first, and keeps what could still pay enough', () => {
    expect(findJobs([job, rich], all)).toEqual([rich, job]);
    expect(findJobs([job, rich], { ...all, least: 34 })).toHaveLength(2);
    expect(findJobs([job, rich], { ...all, least: 35 })).toEqual([rich]);
  });
  it('filters by field, place and words', () => {
    expect(findJobs([job, rich], { ...all, fields: ['kitchen'] })).toEqual([job]);
    expect(findJobs([job, rich], { ...all, places: ['remote'] })).toEqual([rich]);
    expect(findJobs([job, rich], { ...all, q: 'crumb BAK' })).toEqual([job]);
  });
  it('keeps the filter in the address, and takes only what it knows from one', () => {
    const filter = readFilter({ least: '9999', field: 'care,evil,design', place: 'remote', q: 'x' });
    expect(filter).toEqual({ least: 150, fields: ['design', 'care'], places: ['remote'], q: 'x' });
    expect(readFilter(Object.fromEntries(new URLSearchParams(filterQuery(filter))))).toEqual(filter);
    expect(filterQuery(all)).toBe('');
  });
  it('draws the shape of the pay', () => {
    expect(heights([job]).slice(0, 3)).toEqual([1, 1, 0]);
    expect([share(20), share(85), share(400)]).toEqual([0, 50, 100]);
    expect(range(job)).toContain('$27–34k');
  });
});
