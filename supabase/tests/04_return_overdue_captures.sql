-- return_overdue_captures(today): planned captures dated before `today` go back to the inbox.
-- Done, archived, inbox and future captures never move, nor do other users' captures.

call tests.act_as('00000000-0000-0000-0000-00000000000b');
insert into captures (id, text, status, planned_date) values
  ('b3000000-0000-0000-0000-000000000001', 'Bob overdue', 'planned', '2026-11-20');

call tests.act_as('00000000-0000-0000-0000-00000000000a');
insert into captures (id, text, status, planned_date, done_at) values
  ('a3000000-0000-0000-0000-000000000001', 'Overdue', 'planned', '2026-11-30', null),
  ('a3000000-0000-0000-0000-000000000002', 'Way overdue', 'planned', '2026-11-01', null),
  ('a3000000-0000-0000-0000-000000000003', 'Today', 'planned', '2026-12-01', null),
  ('a3000000-0000-0000-0000-000000000004', 'Future', 'planned', '2026-12-05', null);
insert into captures (id, text, status, done_at) values
  ('a3000000-0000-0000-0000-000000000005', 'Done yesterday', 'done', now()),
  ('a3000000-0000-0000-0000-000000000006', 'Archived', 'archived', null),
  ('a3000000-0000-0000-0000-000000000007', 'Inbox', 'inbox', null);

select tests.expect_equal(return_overdue_captures('2026-12-01'), 2, 'returns the number of captures sent back');

select tests.expect_equal(
  (select status::text || '|' || returned || '|' || coalesce(planned_date::text, '-') || '|' || original_date
     from captures where id = 'a3000000-0000-0000-0000-000000000001'),
  'inbox|true|-|2026-11-30', 'an overdue capture goes back to the inbox, flagged with its original date');
select tests.expect_equal(
  (select original_date from captures where id = 'a3000000-0000-0000-0000-000000000002'),
  '2026-11-01'::date, 'an older overdue capture keeps its own original date');
select tests.expect_equal(
  (select status::text from captures where id = 'a3000000-0000-0000-0000-000000000003'),
  'planned', 'a capture planned today stays planned');
select tests.expect_equal(
  (select status::text from captures where id = 'a3000000-0000-0000-0000-000000000004'),
  'planned', 'a future capture stays planned');
select tests.expect_equal(
  (select status::text || '|' || returned from captures where id = 'a3000000-0000-0000-0000-000000000005'),
  'done|false', 'a done capture never comes back');
select tests.expect_equal(
  (select status::text from captures where id = 'a3000000-0000-0000-0000-000000000006'),
  'archived', 'an archived capture never comes back');
select tests.expect_equal(
  (select returned from captures where id = 'a3000000-0000-0000-0000-000000000007'),
  false, 'an inbox capture is not flagged as returned');

select tests.expect_equal(return_overdue_captures('2026-12-01'), 0, 'running it twice the same day is harmless');

call tests.act_as_admin();
select tests.expect_equal(
  (select status::text from captures where id = 'b3000000-0000-0000-0000-000000000001'),
  'planned', 'another user''s captures are untouched');
