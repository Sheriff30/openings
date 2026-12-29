import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Job } from '@/lib/jobs';
import { renderWith } from '@/testing/render';

import { StatusPicker } from './hire-forms';
import { JobBoard } from './job-board';

const actions = vi.hoisted(() => ({
  setStatus: vi.fn(async (_state: unknown, _form: FormData) => ({})),
  postJob: vi.fn(),
  takeDown: vi.fn(),
}));
vi.mock('@/actions/board', () => actions);

const job: Job = {
  id: '1',
  slug: 'baker',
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
const rich: Job = { ...job, id: '2', slug: 'actuary', title: 'Actuary', field: 'numbers', payFrom: 118, payTo: 142 };
const given = { least: 20, fields: [], places: [], q: '' };

describe('the board', () => {
  it('follows the handle, and keeps it in the address', async () => {
    renderWith(<JobBoard jobs={[job, rich]} given={given} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '60' } });
    expect(await screen.findByText('One job')).toBeTruthy();
    expect(location.search).toBe('?least=60');
  });
  it('shows a way back when nothing fits', async () => {
    const { person } = renderWith(<JobBoard jobs={[job, rich]} given={{ ...given, q: 'astronaut' }} />);
    await person.click(screen.getByRole('button', { name: 'Show everything' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});

it('moves an applicant along', async () => {
  const { person } = renderWith(<StatusPicker id="1" name="Tom" status="new" />);
  await person.click(screen.getByRole('button', { name: 'Offer' }));
  expect(actions.setStatus.mock.calls[0]?.[1].get('status')).toBe('offer');
  expect(screen.getByRole('button', { name: 'Offer' }).getAttribute('aria-pressed')).toBe('true');
});
