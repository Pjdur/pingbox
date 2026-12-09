# PingBox

A lightweight, real-time contact widget built for static websites (like GitHub Pages). Visitors can send messages without creating an account and track replies via a unique link, while site owners manage conversations and customize their widget from a live dashboard.

**Live Instance:** [pingbox-app.vercel.app](https://pingbox-app.vercel.app)

---

## Features

- **Embed Anywhere:** Drop a single `<iframe>` snippet onto any static HTML site.
- **Real-Time Messaging:** Powered by Supabase Realtime so visitor messages and owner replies appear instantly without refreshing.
- **Private Tracking Links:** Visitors receive a unique `/contact/[thread-id]` URL to check replies—no visitor login required.
- **Customizable Appearance:** Change the widget's accent color and welcome greeting directly from the owner dashboard.
- **Row Level Security (RLS):** Multi-tenant database schema isolating site threads and settings per owner.

---

## Tech Stack

- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS
- **Backend & Auth:** Supabase (PostgreSQL, Auth, Realtime, RLS)
- **Hosting:** Vercel

---

## Self-Hosting Setup

### 1. Clone & Install

```bash
git clone [https://github.com/YOUR_USERNAME/pingbox.git](https://github.com/YOUR_USERNAME/pingbox.git)
cd pingbox
npm install

```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

```

### 3. Database Schema (Supabase SQL Editor)

Run the following SQL to create the tables, enable Realtime, and apply Row Level Security policies:

```sql
-- Tables
create table public.sites (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references auth.users(id) not null,
  site_name text not null,
  accent_color text default '#2563eb',
  welcome_message text default 'Send a message and we''ll reply directly to your tracking link.',
  created_at timestamp with time zone default now()
);

create table public.threads (
  id uuid default gen_random_uuid() primary key,
  site_id uuid references public.sites(id) on delete cascade not null,
  visitor_email text,
  subject text,
  created_at timestamp with time zone default now()
);

create table public.messages (
  id uuid default gen_random_uuid() primary key,
  thread_id uuid references public.threads(id) on delete cascade not null,
  sender_type text check (sender_type in ('visitor', 'owner')) not null,
  body text not null,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.sites enable row level security;
alter table public.threads enable row level security;
alter table public.messages enable row level security;

-- Sites Policies
create policy "Public can view site widget settings" on public.sites
  for select using (true);

create policy "Owners can insert own sites" on public.sites
  for insert with check (auth.uid() = owner_id);

create policy "Owners can update own sites" on public.sites
  for update using (auth.uid() = owner_id);

-- Threads Policies
create policy "Anyone can create threads" on public.threads
  for insert with check (true);

create policy "Owners can view threads for their sites" on public.threads
  for select using (
    site_id in (select id from public.sites where owner_id = auth.uid())
  );

-- Messages Policies
create policy "Anyone can insert messages" on public.messages
  for insert with check (true);

create policy "Anyone can view messages" on public.messages
  for select using (true);

```

*(Make sure Realtime is enabled on the `threads` and `messages` tables in your Supabase Dashboard under **Database > Replication**).*

### 4. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000/login` to create your owner account and grab your embed snippet from `/dashboard`.

---

## License

MIT
