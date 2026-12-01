-- Test helpers, loaded after the migrations. Everything lives in the `tests` schema.

-- Supabase grants table access to the API roles; RLS then filters the rows.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

create schema tests;
grant usage on schema tests to anon, authenticated;

-- Two users, used by every test file.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.test');

-- Acts as the given user, through the `authenticated` role (RLS applies).
create procedure tests.act_as(user_id uuid)
  language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', user_id::text, false);
  set role authenticated;
end;
$$;
grant execute on procedure tests.act_as(uuid) to authenticated;

-- Back to the superuser (RLS bypassed), to set up or inspect data.
create procedure tests.act_as_admin()
  language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claim.sub', '', false);
end;
$$;

-- Fails unless `statement` raises an error with the given SQLSTATE.
create function tests.expect_error(statement text, expected_state text, description text)
  returns void
  language plpgsql as $$
begin
  execute statement;
  raise exception 'FAIL: % (expected SQLSTATE %, got no error)', description, expected_state;
exception
  when others then
    if sqlerrm like 'FAIL: %' then
      raise;
    end if;
    if sqlstate <> expected_state then
      raise exception 'FAIL: % (expected SQLSTATE %, got % — %)',
        description, expected_state, sqlstate, sqlerrm;
    end if;
    raise notice 'ok - %', description;
end;
$$;
grant execute on function tests.expect_error(text, text, text) to authenticated;

-- Fails unless `actual` equals `expected`.
create function tests.expect_equal(actual anyelement, expected anyelement, description text)
  returns void
  language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'FAIL: % (expected %, got %)', description, expected, actual;
  end if;
  raise notice 'ok - %', description;
end;
$$;
grant execute on function tests.expect_equal(anyelement, anyelement, text) to authenticated;
