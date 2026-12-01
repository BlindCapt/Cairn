-- Table constraints that protect the business rules.

call tests.act_as('00000000-0000-0000-0000-00000000000a');

-- Items
select tests.expect_error($$insert into items (label) values ('')$$, '23514', 'item label cannot be empty');
select tests.expect_error(
  $$insert into items (label, type, duration_min) values ('t', 'task', 30)$$,
  '23514', 'only a block can have a duration');
select tests.expect_error(
  $$insert into items (label, type, duration_min) values ('b', 'block', 0)$$,
  '23514', 'a block duration is positive');
insert into items (id, label, type, duration_min, note_fields) values
  ('a1000000-0000-0000-0000-000000000001', 'Block', 'block', 90, '{"Où j''en suis"}');

-- Profiles
select tests.expect_error(
  $$insert into day_profiles (name, color) values ('p', 'red')$$, '23514', 'profile color is a hex code');
insert into day_profiles (id, name) values ('a1000000-0000-0000-0000-000000000002', 'Profile');
insert into profile_items (profile_id, item_id) values
  ('a1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001');
select tests.expect_error(
  $$insert into profile_items (profile_id, item_id)
    values ('a1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001')$$,
  '23505', 'an item is linked once per profile');
select tests.expect_error(
  $$insert into week_schedule (weekday, profile_id) values (8, 'a1000000-0000-0000-0000-000000000002')$$,
  '23514', 'weekday is between 1 and 7');

-- Checks and notes
insert into item_checks (item_id, day, note) values
  ('a1000000-0000-0000-0000-000000000001', '2026-12-01', '[{"label": "a", "value": "b"}]');
select tests.expect_error(
  $$insert into item_checks (item_id, day) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01')$$,
  '23505', 'an item is checked once per day');
select tests.expect_error(
  $$insert into item_checks (item_id, day, note) values ('a1000000-0000-0000-0000-000000000001', '2026-12-02', '{"a": 1}')$$,
  '23514', 'a note is a JSON array');

-- Block sessions
select tests.expect_error(
  $$insert into block_sessions (item_id, day, status) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01', 'running')$$,
  '23514', 'a running session has resumed_at');
select tests.expect_error(
  $$insert into block_sessions (item_id, day, status, resumed_at) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01', 'paused', now())$$,
  '23514', 'only a running session has resumed_at');
select tests.expect_error(
  $$insert into block_sessions (item_id, day, elapsed_seconds) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01', -1)$$,
  '23514', 'elapsed time is never negative');
insert into block_sessions (item_id, day) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01');
select tests.expect_error(
  $$insert into block_sessions (item_id, day) values ('a1000000-0000-0000-0000-000000000001', '2026-12-01')$$,
  '23505', 'one session per block and per day');

-- Captures
select tests.expect_error(
  $$insert into captures (text, status) values ('x', 'planned')$$, '23514', 'a planned capture has a date');
select tests.expect_error(
  $$insert into captures (text, planned_date) values ('x', '2026-12-01')$$,
  '23514', 'only a planned capture has a date');
select tests.expect_error($$insert into captures (text) values ('')$$, '23514', 'capture text cannot be empty');
select tests.expect_error(
  $$insert into captures (text) values (repeat('a', 501))$$, '23514', 'capture text is at most 500 characters');

-- updated_at is maintained by the trigger.
call tests.act_as_admin();
update items set updated_at = '2000-01-01' where id = 'a1000000-0000-0000-0000-000000000001';
update items set label = 'Block renamed' where id = 'a1000000-0000-0000-0000-000000000001';
select tests.expect_equal(
  (select updated_at > '2000-01-02' from items where id = 'a1000000-0000-0000-0000-000000000001'),
  true, 'updated_at is refreshed on update');
