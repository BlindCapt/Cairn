-- Week schedule writes as the app does them: upsert on (user_id, weekday), user_id from its default.

call tests.act_as('00000000-0000-0000-0000-00000000000a');
insert into day_profiles (id, name) values
  ('a5000000-0000-0000-0000-000000000001', 'Semaine'),
  ('a5000000-0000-0000-0000-000000000002', 'Week-end');

insert into week_schedule (weekday, profile_id) values
  (1, 'a5000000-0000-0000-0000-000000000001'),
  (2, 'a5000000-0000-0000-0000-000000000001')
on conflict (user_id, weekday) do update set profile_id = excluded.profile_id;

-- Same days again with another profile: replaced, not duplicated.
insert into week_schedule (weekday, profile_id) values
  (2, 'a5000000-0000-0000-0000-000000000002'),
  (6, 'a5000000-0000-0000-0000-000000000002')
on conflict (user_id, weekday) do update set profile_id = excluded.profile_id;

select tests.expect_equal(
  (select string_agg(weekday || ':' || p.name, ',' order by weekday)
     from week_schedule w join day_profiles p on p.id = w.profile_id),
  '1:Semaine,2:Week-end,6:Week-end', 'upsert replaces a day''s profile and adds new days');

-- "Aucun" = no row.
delete from week_schedule where weekday in (6);
select tests.expect_equal((select count(*) from week_schedule), 2::bigint, 'a day can go back to none');

-- Deleting a profile frees its days (cascade).
delete from day_profiles where id = 'a5000000-0000-0000-0000-000000000002';
select tests.expect_equal(
  (select string_agg(weekday::text, ',' order by weekday) from week_schedule),
  '1', 'deleting a profile sets its days back to none');

-- Another user's upsert on the same weekday does not touch Alice's day.
call tests.act_as('00000000-0000-0000-0000-00000000000b');
insert into day_profiles (id, name) values ('b5000000-0000-0000-0000-000000000001', 'Bob');
insert into week_schedule (weekday, profile_id) values (1, 'b5000000-0000-0000-0000-000000000001')
on conflict (user_id, weekday) do update set profile_id = excluded.profile_id;

call tests.act_as_admin();
select tests.expect_equal(
  (select count(*) from week_schedule where weekday = 1), 2::bigint,
  'each user has their own Monday');
