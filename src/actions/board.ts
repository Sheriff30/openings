'use server';

import { refresh, revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { type FormAction, readForm, typedIn } from '@/lib/form';
import { FIELDS, PLACES, STATUSES } from '@/lib/jobs';
import { DEFAULT_LANG, isLang, to } from '@/lib/lang';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const FAILED = { problem: 'errors.connection' };
const text = (max: number) => z.string().trim().min(1, 'errors.required').max(max, 'errors.long');
const langOf = (value: unknown) => (typeof value === 'string' && isLang(value) ? value : DEFAULT_LANG);

export const apply: FormAction = async (_state, form) => {
  const schema = z.object({
    job_id: z.uuid(),
    name: text(80),
    email: z.string().trim().min(1, 'errors.required').max(254, 'errors.long').pipe(z.email('errors.email')),
    link: z
      .string()
      .trim()
      .max(300, 'errors.long')
      .pipe(z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'errors.link' })], 'errors.link')),
    note: text(1000),
  });
  const { data, failed } = readForm(schema, form);
  if (failed) return failed;
  await ensureUser();
  const { error } = await (await supabase()).from('applications').insert(data);
  if (error?.code === '23505') return { problem: 'errors.applied', values: typedIn(form) };
  if (error) return { ...FAILED, values: typedIn(form) };
  refresh();
  return { done: 'apply.done' };
};

export const withdraw: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ id: z.uuid() }), form);
  if (!data) return FAILED;
  const { error } = await (await supabase()).from('applications').delete().eq('id', data.id);
  if (error) return FAILED;
  refresh();
  return { done: 'applications.gone' };
};

export const setSaved: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ job: z.uuid(), keep: z.enum(['yes', 'no']) }), form);
  if (!data) return FAILED;
  await ensureUser();
  const saved = (await supabase()).from('saved');
  const { error } = await (data.keep === 'yes'
    ? saved.insert({ job_id: data.job })
    : saved.delete().eq('job_id', data.job));
  if (error && error.code !== '23505') return FAILED;
  refresh();
  return {};
};

export const postJob: FormAction = async (_state, form) => {
  const pay = z.coerce.number('errors.number').int('errors.number').min(10, 'errors.pay').max(400, 'errors.pay');
  const schema = z
    .object({
      company: text(60),
      title: text(80),
      field: z.enum(FIELDS),
      city: text(60),
      place: z.enum(PLACES),
      pay_from: pay,
      pay_to: pay,
      hours: z.coerce.number('errors.number').int('errors.number').min(4, 'errors.hours').max(48, 'errors.hours'),
      about: text(1200),
    })
    .refine((job) => job.pay_to >= job.pay_from, { path: ['pay_to'], error: 'errors.payOrder' })
    .refine((job) => job.pay_to <= job.pay_from * 1.5, { path: ['pay_to'], error: 'errors.payWide' });
  const { data, failed } = readForm(schema, form);
  if (failed) return failed;
  await ensureUser();
  const { data: made, error } = await (await supabase()).from('jobs').insert(data).select('slug').single();
  if (error)
    return { problem: error.message === 'too_many' ? 'errors.tooMany' : 'errors.connection', values: typedIn(form) };
  revalidatePath('/', 'layout');
  redirect(to(langOf(form.get('lang')), `/hire/${made.slug}`));
};

export const takeDown: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ job: z.uuid() }), form);
  if (!data) return FAILED;
  const { error } = await (await supabase()).from('jobs').delete().eq('id', data.job);
  if (error) return FAILED;
  revalidatePath('/', 'layout');
  redirect(to(langOf(form.get('lang')), '/hire'));
};

export const setStatus: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ id: z.uuid(), status: z.enum(STATUSES) }), form);
  if (!data) return FAILED;
  const { error } = await (await supabase()).from('applications').update({ status: data.status }).eq('id', data.id);
  if (error) return FAILED;
  refresh();
  return {};
};

/** An employer's desk with a listing on it, for someone who wants to look around. */
export const openDemo = async (form: FormData) => {
  const lang = langOf(form.get('lang'));
  await ensureUser();
  await (await supabase()).rpc('fill_demo', { language: lang });
  revalidatePath('/', 'layout');
  redirect(to(lang, '/hire'));
};
