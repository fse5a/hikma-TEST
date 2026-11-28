-- تنبيهات الأذكار (إشعار نص بس). مفيش بيانات شخصية: بس عنوان الإشعار وتوقيت الجهاز.
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  tz_offset_min integer not null default 120,
  morning_hour smallint not null default 6 check (morning_hour between 0 and 23),
  evening_hour smallint not null default 17 check (evening_hour between 0 and 23),
  last_morning date,
  last_evening date,
  created_at timestamptz not null default now()
);
-- RLS مفعّل من غير سياسات: الوصول من السيرفر بس (مفتاح الخدمة).
alter table push_subscriptions enable row level security;
