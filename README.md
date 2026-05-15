# FinPilot

FinPilot is a premium personal finance dashboard built with Next.js, React, Tailwind CSS, Recharts, lucide-react, and Supabase. Users sign in with Google, then manage income and expense transactions stored in PostgreSQL with Supabase Row Level Security.

This project was developed as part of the **Modern Application Development - CSD303A Assignment Part 2: Full Stack Application Mini Project**.

## Live Demo

Deployed Website:  
https://fin-pilot-mu.vercel.app/

## Project Overview

FinPilot helps users track income, expenses, balance, and spending patterns in a clean finance dashboard. The app now uses Supabase for Google OAuth authentication and persistent transaction storage, so each user only sees their own saved financial records.

## Features

- Google OAuth login through Supabase Auth
- PostgreSQL-backed transaction storage in `public.transactions`
- Row Level Security-friendly CRUD for the authenticated user's transactions
- Add, delete, clear, and load demo transactions
- Filter transactions by All, Income, or Expense
- View balance, income, expenses, and transaction count cards
- Explore expense category analytics with Recharts
- Review the current monthly income, expenses, and net flow
- Friendly validation, loading, empty, success, and error states
- Responsive finance dashboard UI with optional dark mode

## Tech Stack

| Area | Technology Used |
|---|---|
| Framework | Next.js App Router |
| Frontend Library | React |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Icons | lucide-react |
| Authentication | Supabase Auth with Google OAuth |
| Database | Supabase PostgreSQL |
| Deployment | Vercel |

## Environment Variables

Create `.env.local` locally and configure these values in Vercel:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=
```

For production, set `NEXT_PUBLIC_SITE_URL` to:

```bash
https://fin-pilot-mu.vercel.app
```

Set `NEXT_PUBLIC_SUPABASE_URL` to the Supabase project URL, not the REST endpoint. It should look like:

```bash
https://your-project-ref.supabase.co
```

Do not use a value ending in `/rest/v1`.

## Supabase Setup Note

FinPilot expects this table to exist:

```sql
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric not null,
  type text not null check (type in ('income', 'expense')),
  category text not null,
  transaction_date date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

create policy "Users can read own transactions"
on public.transactions for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own transactions"
on public.transactions for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own transactions"
on public.transactions for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own transactions"
on public.transactions for delete
to authenticated
using (auth.uid() = user_id);
```

Enable Google as an auth provider in Supabase. Add these redirect URLs in Supabase Auth settings:

```text
http://localhost:3000/auth/callback
https://fin-pilot-mu.vercel.app/auth/callback
```

## Frontend Implementation

The frontend is built using Next.js and React. The UI is designed as a modern dashboard with reusable components, summary cards, charts, transaction forms, transaction filters, and responsive layouts.

Tailwind CSS is used for styling to create a clean, polished, and mobile-friendly interface.

Key frontend sections include:

- Google login screen
- Header and user profile controls
- Summary cards
- Add transaction form
- Expense category chart
- Monthly summary section
- Transaction list and filters
- Empty, loading, success, and error states
- Demo data and clear-all controls

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy on Vercel

1. Push this project to a Git repository.
2. Import the repository in Vercel.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`.
4. Keep the default Next.js build settings.
5. Deploy.

FinPilot never uses a Supabase service role key in the frontend. Access to transactions is enforced by Supabase Auth and Row Level Security.
