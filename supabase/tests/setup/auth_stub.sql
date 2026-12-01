-- Minimal stand-in for the Supabase `auth` schema, so the migrations run on a plain Postgres.
-- Only what the migrations and the tests need: auth.users, auth.uid() and the API roles.
-- auth.uid() reads the JWT subject the same way Supabase does (`request.jwt.claim.sub`).

do $$
begin
  create role anon nologin;
exception when duplicate_object then null;
end $$;

do $$
begin
  create role authenticated nologin;
exception when duplicate_object then null;
end $$;

create schema auth;

create table auth.users (
  id    uuid primary key,
  email text
);

create function auth.uid() returns uuid
  language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
