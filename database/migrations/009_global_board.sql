-- لوحة صدارة عامة: رقم لاعب عشوائي + لقب من قايمة ثابتة + أرقام بس. من غير أسماء ولا إيميلات ولا نص حر.
create table if not exists public.hikma_global_board (
  player text primary key check (player ~ '^[a-f0-9]{24}$'),
  nick text not null check (nick ~ '^(أسد|فهد|صقر|نمر|دبدوب|أرنب|نسر|دلفين|فيل|زرافة|باندا|بطريق) [0-9]{4}$'),
  score integer not null default 0 check (score between 0 and 10000000),
  streak integer not null default 0 check (streak between 0 and 100000),
  level integer not null default 1 check (level between 0 and 1000),
  updated_at timestamptz not null default now()
);
create index if not exists idx_hikma_global_board_score on public.hikma_global_board (score desc);
alter table public.hikma_global_board enable row level security;
revoke all on public.hikma_global_board from anon, authenticated;
select cron.unschedule('hikma-board-cleanup') where exists (select 1 from cron.job where jobname='hikma-board-cleanup');
select cron.schedule('hikma-board-cleanup', '23 3 * * *', $$delete from public.hikma_global_board where updated_at < now() - interval '90 days'$$);
