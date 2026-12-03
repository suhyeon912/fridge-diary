-- 여러 앱이 같이 쓰는 클라우드 저장소 (Supabase 대시보드 > SQL Editor 에 붙여넣고 Run, 프로젝트당 한 번)
-- 사용자 × 앱마다 한 줄에 앱 데이터 전체를 저장해요. 다른 사람의 줄은 읽거나 쓸 수 없어요.
-- app 값은 각 앱 app.json 의 slug 예요.

create table if not exists public.app_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  app text not null,
  data jsonb not null,
  saved_at bigint not null default 0,
  primary key (user_id, app)
);

alter table public.app_data enable row level security;

drop policy if exists "app_data: 내 것만" on public.app_data;
create policy "app_data: 내 것만" on public.app_data
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
