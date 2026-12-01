-- A single running block at a time, per user.

call tests.act_as('00000000-0000-0000-0000-00000000000a');
insert into items (id, label, type) values
  ('a2000000-0000-0000-0000-000000000001', 'Block 1', 'block'),
  ('a2000000-0000-0000-0000-000000000002', 'Block 2', 'block');

insert into block_sessions (item_id, day, status, resumed_at, started_at)
  values ('a2000000-0000-0000-0000-000000000001', '2026-12-01', 'running', now(), now());

select tests.expect_error(
  $$insert into block_sessions (item_id, day, status, resumed_at)
    values ('a2000000-0000-0000-0000-000000000002', '2026-12-01', 'running', now())$$,
  '23505', 'a second running block is refused');

-- Pausing the first one, then starting the second one, in that order, works.
update block_sessions
   set status = 'paused', resumed_at = null, elapsed_seconds = 600
 where item_id = 'a2000000-0000-0000-0000-000000000001';
insert into block_sessions (item_id, day, status, resumed_at)
  values ('a2000000-0000-0000-0000-000000000002', '2026-12-01', 'running', now());
select tests.expect_equal(
  (select count(*) from block_sessions where status = 'running'), 1::bigint,
  'pause then start leaves one running block');

-- A running block from a previous day still counts: only one at a time.
select tests.expect_error(
  $$update block_sessions set status = 'running', resumed_at = now()
    where item_id = 'a2000000-0000-0000-0000-000000000001'$$,
  '23505', 'resuming while another block runs is refused');

-- Another user can run a block at the same time.
call tests.act_as('00000000-0000-0000-0000-00000000000b');
insert into items (id, label, type) values ('b2000000-0000-0000-0000-000000000001', 'Bob block', 'block');
insert into block_sessions (item_id, day, status, resumed_at)
  values ('b2000000-0000-0000-0000-000000000001', '2026-12-01', 'running', now());
select tests.expect_equal(
  (select count(*) from block_sessions where status = 'running'), 1::bigint,
  'Bob runs his own block while Alice runs hers');

call tests.act_as_admin();
