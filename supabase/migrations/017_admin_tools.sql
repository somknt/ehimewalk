-- =============================================================================
-- EhimeWalk：017 デモ操作をやめて、管理者ツールにする（2026-12-08 決定）。016 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- 1. ユーザー名「デモ」「demo」「発表用デモ」で、デモ用アカウントにならない（だれでもデモ操作ができる、をやめる）
-- 2. 管理者（profiles.is_admin）だけが、テスト用の操作（コイン・歩数の追加、現地にいるものとしてのチェックイン、
--    発表用データの作成）を使える。管理者の記録はランキングや集計に入らない（is_demo も true にする）
-- 3. 管理者だけが読める集計（admin_get_dashboard）と、フレンドIDでの利用者の確認（admin_find_user）
-- 4. 管理者にする・やめるのは、Supabase の SQL Editor だけでできる（ブラウザからはできない）
--      select public.admin_grant('ABCD-1234');          -- そのフレンドIDのアカウントを管理者にする
--      select public.admin_grant('ABCD-1234', false);   -- 管理者をやめる
-- - いまデモ用アカウントになっている人は、ふつうのアカウントに戻す（ABCD-2345 の持ち主と管理者は除く）。
--   デモで足した歩数・コインの記録はそのまま（その日の歩数はランキングの対象外のまま）
-- =============================================================================

alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function private.is_admin(p_user_id uuid)
returns boolean language sql stable set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where user_id = p_user_id), false);
$$;

create or replace function private.require_admin(p_user_id uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not private.is_admin(p_user_id) then
    perform private.fail('demo_unavailable', 'この操作は、管理者のアカウントだけが使えます。');
  end if;
end;
$$;

-- 001 の require_demo（デモ操作・現地にいるものとしてのチェックインの確認）を、管理者だけにする
create or replace function private.require_demo(p_user_id uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  perform private.require_admin(p_user_id);
end;
$$;

-- いまのデモ用アカウントを、ふつうのアカウントに戻す（管理者と ABCD-2345 の持ち主は除く）
update public.profiles set is_demo = false, updated_at = pg_catalog.now()
 where is_demo and not is_admin and friend_code is distinct from private.demo_friend_code();

-- 画面に渡すプロフィール（001 の内容に isAdmin を足す）
create or replace function private.profile_json(p_user_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'userId', p.user_id,
    'username', p.username,
    'friendCode', p.friend_code,
    'selectedRegion', p.selected_region,
    'ehimeRankingOptIn', p.ehime_ranking_opt_in,
    'titleId', p.title_id,
    'title', private.title_name(p.title_id),
    'dailyGoal', p.daily_goal,
    'onboarded', p.onboarded,
    'reduceGachaEffects', p.reduce_gacha_effects,
    'isDemo', p.is_demo,
    'isAdmin', p.is_admin,
    'createdAt', private.iso(p.created_at)
  )
  from public.profiles p where p.user_id = p_user_id;
$$;

-- キャラクター作成（1 アカウント 1 回）。005 の内容から、ユーザー名でデモ用アカウントにする部分を外した
create or replace function public.complete_onboarding(
  p_username text, p_character_name text, p_appearance jsonb, p_top_item_id text, p_bottom_item_id text
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_name text := pg_catalog.btrim(coalesce(p_character_name, ''));
  v_username text := pg_catalog.btrim(coalesce(p_username, ''));
begin
  if char_length(v_name) = 0 then perform private.fail('invalid_input', 'キャラクターの名前を入力してください。'); end if;
  if char_length(v_name) > 12 then perform private.fail('invalid_input', 'キャラクターの名前は12文字以内で入力してください。'); end if;
  if char_length(v_username) = 0 then perform private.fail('invalid_input', 'ユーザー名を入力してください。'); end if;
  if char_length(v_username) > 12 then perform private.fail('invalid_input', 'ユーザー名は12文字以内で入力してください。'); end if;
  if p_appearance is null or jsonb_typeof(p_appearance) <> 'object'
     or coalesce(p_appearance ->> 'hairStyle', '') not in ('short', 'bob', 'long')
     or coalesce(p_appearance ->> 'hairColor', '') not in ('black', 'brown', 'mikan', 'blonde', 'seto', 'pink')
     or coalesce(p_appearance ->> 'skinTone', '') not in ('light', 'medium', 'tan', 'deep')
     or coalesce(p_appearance ->> 'eyeColor', '') not in ('brown', 'black', 'blue', 'green') then
    perform private.fail('invalid_input', '見た目をすべて選んでください。');
  end if;
  if not exists (select 1 from public.items where item_id = p_top_item_id and starter_choice = 'top')
     or not exists (select 1 from public.items where item_id = p_bottom_item_id and starter_choice = 'bottom') then
    perform private.fail('invalid_input', '選べない服が指定されました。');
  end if;

  perform private.lock_user(v_uid);
  if (select onboarded from public.profiles where user_id = v_uid) then
    perform private.fail('invalid_input', 'キャラクターはすでに作成済みです。');
  end if;

  insert into public.inventory (user_id, item_id, acquired_via)
  values (v_uid, p_top_item_id, 'starter'), (v_uid, p_bottom_item_id, 'starter')
  on conflict (user_id, item_id) do nothing;
  delete from public.character_equipment where user_id = v_uid;
  insert into public.character_equipment (user_id, slot, item_id)
    select v_uid, slot, item_id from public.items where is_default_starter and slot not in ('top', 'bottom');
  insert into public.character_equipment (user_id, slot, item_id) values (v_uid, 'top', p_top_item_id), (v_uid, 'bottom', p_bottom_item_id);
  update public.characters
     set name = v_name, hair_style = p_appearance ->> 'hairStyle', hair_color = p_appearance ->> 'hairColor',
         skin_tone = p_appearance ->> 'skinTone', eye_color = p_appearance ->> 'eyeColor', updated_at = pg_catalog.now()
   where user_id = v_uid;
  update public.profiles set username = v_username, onboarded = true, updated_at = pg_catalog.now() where user_id = v_uid;
  return private.session_json(v_uid);
end;
$$;

-- ---- 管理者にする・やめる（SQL Editor・service_role だけ） ----
create or replace function public.admin_grant(p_friend_code text, p_admin boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := pg_catalog.upper(pg_catalog.replace(pg_catalog.btrim(coalesce(p_friend_code, '')), '-', ''));
  v_uid uuid;
begin
  select user_id into v_uid from public.profiles where friend_code = v_code;
  if v_uid is null then perform private.fail('not_found', 'そのフレンドIDのアカウントはありません。'); end if;
  -- 管理者はテスト用の操作をするので、ランキング・集計の対象外（is_demo）にもする。やめるときは両方戻す
  update public.profiles
     set is_admin = coalesce(p_admin, true),
         is_demo = case when coalesce(p_admin, true) then true else (friend_code = private.demo_friend_code()) end,
         updated_at = pg_catalog.now()
   where user_id = v_uid;
  return jsonb_build_object('friendCode', v_code, 'isAdmin', coalesce(p_admin, true));
end;
$$;

-- ---- 管理者：発表用のフレンドID（ABCD-2345）を自分にする ----
create or replace function public.admin_take_presenter_code()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_holder uuid;
begin
  perform private.require_admin(v_uid);
  select user_id into v_holder from public.profiles where friend_code = private.demo_friend_code();
  perform private.assign_demo_account(v_uid);
  -- 前の持ち主は新しいIDになる。管理者でなければ、ふつうのアカウントに戻す（ランキング・集計に入る）
  if v_holder is not null and v_holder <> v_uid then
    update public.profiles set is_demo = false, updated_at = pg_catalog.now()
     where user_id = v_holder and not is_admin;
  end if;
  return private.session_json(v_uid);
end;
$$;

-- ---- 管理者：集計（全体の数と、直近 14 日の日ごとの数）。管理者・デモ用アカウントは入れない ----
create or replace function public.admin_get_dashboard()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_today date := private.jst_today();
begin
  perform private.require_admin(v_uid);
  return jsonb_build_object(
    'generatedAt', private.iso(pg_catalog.now()),
    'today', private.date_key(v_today),
    'users', (select jsonb_build_object(
        'total', count(*) filter (where p.onboarded),
        'newToday', count(*) filter (where p.onboarded and (p.created_at at time zone 'Asia/Tokyo')::date = v_today),
        'new7d', count(*) filter (where p.onboarded and (p.created_at at time zone 'Asia/Tokyo')::date > v_today - 7),
        'excluded', count(*) filter (where p.is_demo or p.is_admin))
      from public.profiles p),
    'active', (select jsonb_build_object(
        'today', count(distinct a.user_id) filter (where a.active_date = v_today),
        'd7', count(distinct a.user_id) filter (where a.active_date > v_today - 7),
        'd30', count(distinct a.user_id) filter (where a.active_date > v_today - 30))
      from public.activity_days a join public.profiles p on p.user_id = a.user_id and not p.is_demo),
    'steps', (select jsonb_build_object(
        'today', coalesce(sum(r.steps) filter (where r.step_date = v_today), 0),
        'd7', coalesce(sum(r.steps) filter (where r.step_date > v_today - 7), 0),
        'avgPerUserDay7d', coalesce(round(avg(r.steps) filter (where r.step_date > v_today - 7 and r.steps > 0)), 0),
        'bySource7d', coalesce((select jsonb_object_agg(s.source, s.n) from (
            select r2.source::text as source, count(*) as n from public.step_records r2 join public.profiles p2 on p2.user_id = r2.user_id
             where not p2.is_demo and r2.step_date > v_today - 7 group by r2.source) s), '{}'::jsonb))
      from public.step_records r join public.profiles p on p.user_id = r.user_id and not p.is_demo),
    'checkIns', (select jsonb_build_object(
        'today', count(*) filter (where w.reward_date = v_today),
        'd7', count(*) filter (where w.reward_date > v_today - 7),
        'small7d', count(*) filter (where w.reward_date > v_today - 7 and w.kind = 'small'),
        'spot7d', count(*) filter (where w.reward_date > v_today - 7 and w.kind = 'spot'),
        'verified7d', count(*) filter (where w.reward_date > v_today - 7 and w.verified))
      from public.spot_rewards w join public.profiles p on p.user_id = w.user_id and not p.is_demo),
    'visits', (select jsonb_build_object(
        'total', count(*),
        'viaAiQuest', count(*) filter (where v.via = 'ai_quest'),
        'viaList', count(*) filter (where v.via = 'list'),
        'municipalities', count(distinct s.municipality_code))
      from public.visits v join public.profiles p on p.user_id = v.user_id and not p.is_demo
      join public.spots s on s.spot_id = v.spot_id),
    'aiQuests7d', (select count(*) from public.ai_quests q join public.profiles p on p.user_id = q.user_id and not p.is_demo
                    where (q.created_at at time zone 'Asia/Tokyo')::date > v_today - 7),
    'gachaDraws7d', (select count(*) from public.gacha_draws g join public.profiles p on p.user_id = g.user_id and not p.is_demo
                      where (g.created_at at time zone 'Asia/Tokyo')::date > v_today - 7),
    'iphoneImports7d', (select count(*) from public.step_import_tokens t join public.profiles p on p.user_id = t.user_id and not p.is_demo
                         where t.used_at is not null and (t.used_at at time zone 'Asia/Tokyo')::date > v_today - 7),
    -- 日ごと（古い順・14 日）
    'daily', (select jsonb_agg(jsonb_build_object(
        'date', private.date_key(d.day),
        'activeUsers', (select count(distinct a.user_id) from public.activity_days a join public.profiles p on p.user_id = a.user_id and not p.is_demo
                         where a.active_date = d.day),
        'steps', (select coalesce(sum(r.steps), 0) from public.step_records r join public.profiles p on p.user_id = r.user_id and not p.is_demo
                   where r.step_date = d.day),
        'checkIns', (select count(*) from public.spot_rewards w join public.profiles p on p.user_id = w.user_id and not p.is_demo
                      where w.reward_date = d.day),
        'newUsers', (select count(*) from public.profiles p where p.onboarded and not p.is_demo
                      and (p.created_at at time zone 'Asia/Tokyo')::date = d.day)) order by d.day)
      from pg_catalog.generate_series(v_today - 13, v_today, interval '1 day') g(x), lateral (select g.x::date as day) d),
    -- よく訪れられている中・大スポット（上位 10）
    'topSpots', coalesce((select jsonb_agg(t order by t.visits desc, t.name) from (
        select s.spot_id as "spotId", s.name, s.tier, s.municipality, count(*) as visits,
               count(*) filter (where v.via = 'ai_quest') as "viaAiQuest"
          from public.visits v join public.profiles p on p.user_id = v.user_id and not p.is_demo
          join public.spots s on s.spot_id = v.spot_id
         group by s.spot_id, s.name, s.tier, s.municipality order by count(*) desc, s.name limit 10) t), '[]'::jsonb),
    -- 市町ごとの訪問（中・大スポット・小スポットのチェックイン）
    'byMunicipality', coalesce((select jsonb_agg(m order by m.visits desc, m.municipality) from (
        select s.municipality, count(*) as visits from public.spot_rewards w
          join public.profiles p on p.user_id = w.user_id and not p.is_demo
          join public.spots s on s.spot_id = w.spot_id
         where w.reward_date > v_today - 30
         group by s.municipality) m), '[]'::jsonb)
  );
end;
$$;

-- ---- 管理者：フレンドIDで利用者の状況を確かめる（問い合わせの対応用。位置は持っていないので出ない） ----
create or replace function public.admin_find_user(p_friend_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_today date := private.jst_today();
  v_code text := pg_catalog.upper(pg_catalog.replace(pg_catalog.btrim(coalesce(p_friend_code, '')), '-', ''));
  p public.profiles;
begin
  perform private.require_admin(v_uid);
  select * into p from public.profiles where friend_code = v_code;
  if not found then return jsonb_build_object('found', false); end if;
  return jsonb_build_object(
    'found', true,
    'profile', private.profile_json(p.user_id),
    'balance', private.balance_json(p.user_id),
    'lastActive', (select private.date_key(max(active_date)) from public.activity_days where user_id = p.user_id),
    'activeDays', (select count(*) from public.activity_days where user_id = p.user_id),
    'steps7d', coalesce((select jsonb_agg(jsonb_build_object('date', private.date_key(step_date), 'steps', steps, 'source', source,
                                                             'verification', verification) order by step_date)
                           from public.step_records where user_id = p.user_id and step_date > v_today - 7), '[]'::jsonb),
    'visits', (select count(*) from public.visits where user_id = p.user_id),
    'checkIns7d', (select count(*) from public.spot_rewards where user_id = p.user_id and reward_date > v_today - 7),
    'friends', (select count(*) from public.friendships where p.user_id in (user_low, user_high) and status = 'accepted'),
    'gachaDraws', (select count(*) from public.gacha_draws where user_id = p.user_id),
    'lastIphoneImport', (select private.iso(max(used_at)) from public.step_import_tokens where user_id = p.user_id)
  );
end;
$$;

-- ---- 権限 ----
revoke all on function public.admin_grant(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_grant(text, boolean) to service_role;
revoke all on function public.admin_take_presenter_code() from public, anon, authenticated;
grant execute on function public.admin_take_presenter_code() to authenticated;
revoke all on function public.admin_get_dashboard() from public, anon, authenticated;
grant execute on function public.admin_get_dashboard() to authenticated;
revoke all on function public.admin_find_user(text) from public, anon, authenticated;
grant execute on function public.admin_find_user(text) to authenticated;
revoke all on function public.complete_onboarding(text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.complete_onboarding(text, text, jsonb, text, text) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
