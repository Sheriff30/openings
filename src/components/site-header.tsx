import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { getApplications, getMailbox } from '@/server/board';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

import { AccountMenu } from './account-menu';
import { LanguageLink } from './language-link';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const [user, sent, mailbox] = await Promise.all([getUser(), getApplications(), getMailbox()]);
  const waiting = mailbox.filter(({ status }) => status === 'new').length;
  const links = [
    { path: '/', key: 'nav.jobs', count: 0 },
    { path: '/applications', key: 'nav.applications', count: sent.length },
    { path: '/hire', key: 'nav.hire', count: waiting },
  ];
  return (
    <header className="border-b-4 border-fg">
      <a href="#main" className="sr-only z-50 rounded-md bg-surface p-3 focus-ring focus:not-sr-only focus:absolute">
        {t('site.skip')}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-6">
        <Logo lang={lang} name={t('site.name')} />
        <nav aria-label={t('site.main')} className="flex items-center max-md:order-4 max-md:w-full md:ms-4">
          {links.map(({ path, key, count }, index) => (
            <Link
              key={path}
              href={to(lang, path)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-md font-semibold whitespace-nowrap text-fg focus-ring hover:bg-hover ${index ? '' : 'max-md:ps-0'}`}
            >
              {t(key)}
              {count > 0 && (
                <span
                  key={count}
                  className="flex h-5 min-w-5 animate-in items-center justify-center rounded-full bg-accent px-1 text-2xs font-bold text-accent-fg tabular-nums zoom-in-50"
                >
                  {count}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center">
          <LanguageLink />
          <ThemeToggle />
          <div className="ms-2">
            <AccountMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  );
}
