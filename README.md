# Openings

A job board that says the salary first: a ruler of pay to drag, jobs that open with the number, and a desk for whoever is hiring.

**Live:** https://openings-sand.vercel.app

## What it does

- A ruler of pay: the shape shows how many jobs reach each amount, and the list follows the handle as it moves
- Each job starts with its number, says what that is by the hour, and stands next to others of its kind
- Apply with a few lines, follow where it stands, withdraw, save for later
- A desk for employers, with a sample one to look around: listings, the people who wrote, and an answer for each
- No account needed: a visitor becomes a guest, and keeps everything if they sign up later

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- A listing without a number, or with a range too wide to mean anything, is refused by the database itself (`honest_range`)
- The filter is in the address, so a search can be sent or kept, and the page arrives already filtered

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `openings` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
