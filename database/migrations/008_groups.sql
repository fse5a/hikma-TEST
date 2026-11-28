-- مجموعات الفصل والعيلة: أرقام بس، من غير أسماء ولا إيميلات. الدخول بكود عشوائي فقط من خلال دالة الخادم.
create table if not exists public.hikma_groups (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),
  kind text not null check (kind in ('class','family')),
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists public.hikma_group_progress (
  code text not null references public.hikma_groups(code) on delete cascade,
  nick text not null check (nick in ('أسد','فهد','صقر','نمر','دبدوب','أرنب','نسر','دلفين','فيل','زرافة','باندا','بطريق')),
  pages integer not null default 0 check (pages between 0 and 100000),
  minutes integer not null default 0 check (minutes between 0 and 100000),
  level integer not null default 1 check (level between 0 and 1000),
  score integer not null default 0 check (score between 0 and 10000000),
  updated_at timestamptz not null default now(),
  primary key (code, nick)
);
alter table public.hikma_groups enable row level security;
alter table public.hikma_group_progress enable row level security;
revoke all on public.hikma_groups, public.hikma_group_progress from anon, authenticated;
-- مفيش policies: القراءة والكتابة من service_role بس (دالة الخادم بتتحقق من الكود)
create extension if not exists pg_cron;
select cron.unschedule('hikma-groups-cleanup') where exists (select 1 from cron.job where jobname='hikma-groups-cleanup');
select cron.schedule('hikma-groups-cleanup', '17 3 * * *', $$delete from public.hikma_groups where last_seen < now() - interval '90 days'$$);
