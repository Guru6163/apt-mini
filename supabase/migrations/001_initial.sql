create extension if not exists "pgcrypto";

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  scenario_id text not null,
  role text not null,
  candidate_name text,
  status text not null default 'intro' check (status in ('intro', 'active', 'submitted', 'evaluated')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);

create table if not exists work_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists work_events_session_id_created_at_idx
  on work_events (session_id, created_at);

create table if not exists submissions (
  session_id uuid primary key references sessions(id) on delete cascade,
  summary text not null,
  root_cause text not null,
  evidence text[] not null default '{}',
  recommended_actions text[] not null default '{}',
  risk_assessment text,
  created_at timestamptz not null default now()
);

create table if not exists evaluations (
  session_id uuid primary key references sessions(id) on delete cascade,
  report jsonb not null,
  model text not null,
  created_at timestamptz not null default now()
);

alter table sessions enable row level security;
alter table work_events enable row level security;
alter table submissions enable row level security;
alter table evaluations enable row level security;

create policy "Allow public read sessions"
  on sessions for select using (true);

create policy "Allow public insert sessions"
  on sessions for insert with check (true);

create policy "Allow public update sessions"
  on sessions for update using (true);

create policy "Allow public read work_events"
  on work_events for select using (true);

create policy "Allow public insert work_events"
  on work_events for insert with check (true);

create policy "Allow public read submissions"
  on submissions for select using (true);

create policy "Allow public insert submissions"
  on submissions for insert with check (true);

create policy "Allow public read evaluations"
  on evaluations for select using (true);

create policy "Allow public insert evaluations"
  on evaluations for insert with check (true);
