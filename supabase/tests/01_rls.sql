-- Row Level Security: a user never sees nor changes another user's rows,
-- and composite foreign keys forbid linking two users' data.

-- Alice's data.
call tests.act_as('00000000-0000-0000-0000-00000000000a');
insert into items (id, label, type) values
  ('a0000000-0000-0000-0000-000000000001', 'Alice task', 'task');
insert into day_profiles (id, name) values
  ('a0000000-0000-0000-0000-000000000002', 'Alice profile');
insert into profile_items (profile_id, item_id, level) values
  ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'minimum');
insert into week_schedule (weekday, profile_id) values (1, 'a0000000-0000-0000-0000-000000000002');
insert into profile_overrides (day, profile_id) values
  ('2026-12-01', 'a0000000-0000-0000-0000-000000000002');
insert into item_checks (item_id, day) values ('a0000000-0000-0000-0000-000000000001', '2026-12-01');
insert into captures (id, text) values ('a0000000-0000-0000-0000-000000000003', 'Alice capture');

select tests.expect_equal(
  (select user_id from items where id = 'a0000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'user_id defaults to auth.uid()');

-- Bob sees nothing of Alice's.
call tests.act_as('00000000-0000-0000-0000-00000000000b');
select tests.expect_equal((select count(*) from items), 0::bigint, 'Bob sees no items of Alice');
select tests.expect_equal((select count(*) from day_profiles), 0::bigint, 'Bob sees no profiles of Alice');
select tests.expect_equal((select count(*) from profile_items), 0::bigint, 'Bob sees no profile_items of Alice');
select tests.expect_equal((select count(*) from week_schedule), 0::bigint, 'Bob sees no week_schedule of Alice');
select tests.expect_equal((select count(*) from profile_overrides), 0::bigint, 'Bob sees no overrides of Alice');
select tests.expect_equal((select count(*) from item_checks), 0::bigint, 'Bob sees no item_checks of Alice');
select tests.expect_equal((select count(*) from block_sessions), 0::bigint, 'Bob sees no block_sessions of Alice');
select tests.expect_equal((select count(*) from captures), 0::bigint, 'Bob sees no captures of Alice');

-- Bob cannot change or delete Alice's rows (RLS filters them out: 0 rows affected).
update items set label = 'hacked' where id = 'a0000000-0000-0000-0000-000000000001';
delete from captures where id = 'a0000000-0000-0000-0000-000000000003';

-- Bob cannot write rows on Alice's behalf.
select tests.expect_error(
  $$insert into items (label, user_id) values ('x', '00000000-0000-0000-0000-00000000000a')$$,
  '42501', 'Bob cannot insert an item owned by Alice');

-- Composite foreign keys: Bob cannot link Alice's item or profile to his own data.
insert into day_profiles (id, name) values ('b0000000-0000-0000-0000-000000000002', 'Bob profile');
insert into items (id, label) values ('b0000000-0000-0000-0000-000000000001', 'Bob task');
select tests.expect_error(
  $$insert into profile_items (profile_id, item_id)
    values ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001')$$,
  '23503', 'Bob cannot add Alice''s item to his profile');
select tests.expect_error(
  $$insert into week_schedule (weekday, profile_id) values (2, 'a0000000-0000-0000-0000-000000000002')$$,
  '23503', 'Bob cannot schedule Alice''s profile');
select tests.expect_error(
  $$insert into item_checks (item_id, day) values ('a0000000-0000-0000-0000-000000000001', '2026-12-01')$$,
  '23503', 'Bob cannot check Alice''s item');
select tests.expect_error(
  $$insert into block_sessions (item_id, day) values ('a0000000-0000-0000-0000-000000000001', '2026-12-01')$$,
  '23503', 'Bob cannot start a session on Alice''s item');

-- Alice's rows are untouched.
call tests.act_as_admin();
select tests.expect_equal(
  (select label from items where id = 'a0000000-0000-0000-0000-000000000001'),
  'Alice task', 'Alice''s item was not updated by Bob');
select tests.expect_equal(
  (select count(*) from captures where id = 'a0000000-0000-0000-0000-000000000003'),
  1::bigint, 'Alice''s capture was not deleted by Bob');

-- Anonymous visitors see nothing.
set role anon;
select tests.expect_error('select count(*) from public.items', '42501', 'anon cannot read items');
reset role;
