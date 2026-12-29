import 'server-only';

import { cache } from 'react';
import { z } from 'zod';

import { FIELDS, inLang, type Job, pick, PLACES } from '@/lib/jobs';
import type { Lang } from '@/lib/lang';

import { supabase } from './supabase';
import { getUser } from './user';

const duties = z.array(z.object({ en: z.string(), ar: z.string() }));

export const getJobs = cache(async (lang: Lang): Promise<Job[]> => {
  const { data, error } = await (await supabase()).from('jobs').select('*').order('posted_on', { ascending: false });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    company: row.company,
    title: (lang === 'ar' && row.title_ar) || row.title,
    field: pick(row.field, FIELDS, 'build'),
    city: (lang === 'ar' && row.city_ar) || row.city,
    place: pick(row.place, PLACES, 'office'),
    payFrom: row.pay_from,
    payTo: row.pay_to,
    hours: row.hours,
    about: (lang === 'ar' && row.about_ar) || row.about,
    duties: inLang(duties.parse(row.duties), lang),
    postedOn: row.posted_on,
    isMine: row.owner_id !== null,
  }));
});

/** What this person has sent: not what was sent to them. */
export const getApplications = cache(async () => {
  const user = await getUser();
  if (!user) return [];
  const { data, error } = await (
    await supabase()
  )
    .from('applications')
    .select('id, job_id, status, sent_at, note')
    .eq('user_id', user.id)
    .order('sent_at', { ascending: false });
  if (error) throw error;
  return data;
});

export const getSaved = cache(async () => {
  if (!(await getUser())) return [];
  const { data, error } = await (await supabase()).from('saved').select('job_id');
  if (error) throw error;
  return data.map(({ job_id: id }) => id);
});

export const getApplicants = async (job: string) => {
  const { data, error } = await (
    await supabase()
  )
    .from('applications')
    .select('*')
    .eq('job_id', job)
    .order('sent_at', { ascending: false });
  if (error) throw error;
  return data;
};
/** How many have written to each of somebody's listings, and how many of them are waiting. */
export const getMailbox = cache(async () => {
  const user = await getUser();
  if (!user) return [];
  const { data, error } = await (
    await supabase()
  )
    .from('applications')
    .select('job_id, status')
    .or(`user_id.is.null,user_id.neq.${user.id}`);
  if (error) throw error;
  return data;
});
