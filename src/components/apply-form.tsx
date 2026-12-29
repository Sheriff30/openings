'use client';

import { Bookmark } from 'lucide-react';

import { apply, setSaved, withdraw } from '@/actions/board';
import { cn } from '@/lib/cn';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Field, SubmitButton, TextField } from '@/ui';

export function ApplyForm({ job, name, email }: { job: string; name: string; email: string }) {
  const { t } = useLanguage();
  return (
    <ActionForm action={apply} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="job_id" value={job} />
      <Field name="name" label={t('auth.name')} autoComplete="name" dir="auto" required defaultValue={name} />
      <Field
        name="email"
        type="email"
        label={t('auth.email')}
        autoComplete="email"
        dir="ltr"
        required
        defaultValue={email}
      />
      <TextField
        name="note"
        label={t('apply.note')}
        hint={t('apply.noteHint')}
        dir="auto"
        rows={5}
        maxLength={1000}
        required
        className="sm:col-span-2"
      />
      <Field
        name="link"
        type="url"
        label={t('apply.link')}
        hint={t('apply.linkHint')}
        dir="ltr"
        placeholder="https://"
        className="sm:col-span-2"
      />
      <SubmitButton size="lg" className="w-fit">
        {t('apply.submit')}
      </SubmitButton>
    </ActionForm>
  );
}

export function SaveJob({ job, isSaved }: { job: string; isSaved: boolean }) {
  const { t } = useLanguage();
  return (
    <ActionForm action={setSaved}>
      <input type="hidden" name="job" value={job} />
      <input type="hidden" name="keep" value={isSaved ? 'no' : 'yes'} />
      <SubmitButton variant="outline" size="lg">
        <Bookmark aria-hidden="true" className={cn(isSaved && 'fill-current')} />
        {t(isSaved ? 'job.saved' : 'job.save')}
      </SubmitButton>
    </ActionForm>
  );
}

export function Withdraw({ id, title }: { id: string; title: string }) {
  const { t } = useLanguage();
  return (
    <ActionForm action={withdraw}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="ghost" aria-label={t('applications.withdrawOne', { title })}>
        {t('applications.withdraw')}
      </SubmitButton>
    </ActionForm>
  );
}
