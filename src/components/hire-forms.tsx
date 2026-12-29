'use client';

import { useState } from 'react';

import { postJob, setStatus, takeDown } from '@/actions/board';
import { cn } from '@/lib/cn';
import { FIELDS, PLACES, type Status, STATUSES } from '@/lib/jobs';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Button, Dialog, Field, SelectField, SubmitButton, TextField } from '@/ui';

export function PostForm() {
  const { t, lang } = useLanguage();
  return (
    <ActionForm action={postJob} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="lang" value={lang} />
      <fieldset className="grid gap-5 rounded-lg bg-surface p-5 sm:col-span-2 sm:grid-cols-3 sm:p-6">
        <legend className="float-start font-display text-xl sm:col-span-3">{t('hire.payFirst')}</legend>
        <Field
          name="pay_from"
          type="number"
          inputMode="numeric"
          min={10}
          max={400}
          label={t('hire.payFrom')}
          hint={t('hire.payHint')}
          dir="ltr"
          required
        />
        <Field
          name="pay_to"
          type="number"
          inputMode="numeric"
          min={10}
          max={400}
          label={t('hire.payTo')}
          hint={t('hire.payWide')}
          dir="ltr"
          required
        />
        <Field
          name="hours"
          type="number"
          inputMode="numeric"
          min={4}
          max={48}
          defaultValue={38}
          label={t('hire.hours')}
          dir="ltr"
          required
        />
      </fieldset>
      <Field name="title" label={t('hire.title')} dir="auto" required />
      <Field name="company" label={t('hire.company')} dir="auto" autoComplete="organization" required />
      <Field name="city" label={t('hire.city')} dir="auto" required />
      <SelectField name="place" label={t('hire.place')} defaultValue="office">
        {PLACES.map((place) => (
          <option key={place} value={place}>
            {t(`place.${place}`)}
          </option>
        ))}
      </SelectField>
      <SelectField name="field" label={t('hire.field')} defaultValue="build" className="sm:col-span-2">
        {FIELDS.map((field) => (
          <option key={field} value={field}>
            {t(`field.${field}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        name="about"
        label={t('hire.about')}
        hint={t('hire.aboutHint')}
        dir="auto"
        rows={6}
        maxLength={1200}
        required
        className="sm:col-span-2"
      />
      <SubmitButton size="lg" className="w-fit">
        {t('hire.submit')}
      </SubmitButton>
    </ActionForm>
  );
}

/** Where someone stands. A press moves them; it is shown at once and settles when the server agrees. */
export function StatusPicker({ id, name, status }: { id: string; name: string; status: Status }) {
  const { t } = useLanguage();
  const [shown, setShown] = useState(status);
  return (
    <ActionForm action={setStatus} aria-label={t('hire.statusOf', { name })} className="flex flex-wrap gap-1">
      <input type="hidden" name="id" value={id} />
      {STATUSES.map((each) => (
        <button
          key={each}
          type="submit"
          name="status"
          value={each}
          aria-pressed={shown === each}
          onClick={() => setShown(each)}
          className={cn(
            'cursor-pointer rounded-md px-3 py-1.5 text-base font-semibold focus-ring',
            shown === each
              ? each === 'no'
                ? 'bg-fg text-fg-inverse'
                : 'bg-accent text-accent-fg'
              : 'text-fg-muted hover:bg-hover hover:text-fg',
          )}
        >
          {t(`status.${each}`)}
        </button>
      ))}
    </ActionForm>
  );
}

export function TakeDown({ job }: { job: string }) {
  const { t, lang } = useLanguage();
  return (
    <Dialog
      trigger={<Button variant="outline">{t('hire.takeDown')}</Button>}
      title={t('hire.takeDownTitle')}
      text={t('hire.takeDownText')}
    >
      <ActionForm action={takeDown} className="flex flex-col gap-4">
        <input type="hidden" name="job" value={job} />
        <input type="hidden" name="lang" value={lang} />
        <SubmitButton variant="danger" className="self-end">
          {t('hire.takeDownYes')}
        </SubmitButton>
      </ActionForm>
    </Dialog>
  );
}
