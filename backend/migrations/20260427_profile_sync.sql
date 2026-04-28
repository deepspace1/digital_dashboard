-- Keep public.profiles in sync with Supabase Auth users.
-- This prevents score inserts from failing when an authenticated user exists
-- but their application profile row has not been created yet.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    charity_id,
    charity_percentage
  )
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'charity_id', '')::uuid,
    coalesce((new.raw_user_meta_data ->> 'charity_percentage')::numeric, 0.10)
  )
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, profiles.full_name),
    charity_id = coalesce(excluded.charity_id, profiles.charity_id),
    charity_percentage = coalesce(excluded.charity_percentage, profiles.charity_percentage);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (
  id,
  full_name,
  charity_id,
  charity_percentage
)
select
  u.id,
  nullif(u.raw_user_meta_data ->> 'full_name', ''),
  nullif(u.raw_user_meta_data ->> 'charity_id', '')::uuid,
  coalesce((u.raw_user_meta_data ->> 'charity_percentage')::numeric, 0.10)
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
