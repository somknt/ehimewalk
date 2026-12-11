-- =============================================================================
-- EhimeWalk：026 クエストを「通常クエスト（デイリー・メイン）」「グローバルクエスト」「AIクエスト」にする（2026-12-11 決定）。
-- 025 のあとに実行する。何回実行してもよい。データは消さない
--
-- デイリークエスト（public.daily_missions・public.daily_mission_sets）
-- - 毎日 4 つ：「アプリをひらく」（login。いままでのログインボーナス）＋ ほかの種類（歩数・チェックイン・ガチャ。グローバルは 027 でなくした）から
--   3 つ。その日（日本時間）はじめて開いたときにランダムで決め、その日は変えない
-- - 1 つクリアして受け取るごとに、みかんポイント 10（mikan_point_transactions：reason = 'daily_mission'、ref_key = 日付:ミッション ID）
-- - 4 つ全部を受け取ると、コイン 50（coin_transactions：reason = 'quest_reward'、ref_key = daily:日付）
-- - ログインボーナス（10 コイン）はなくなる。claim_login_bonus は「アプリをひらく」を受け取る関数にする（古い画面のため）。
--   残高の loginBonusClaimedToday は「アプリをひらく」を受け取ったか、loginBonusAmount は 10（みかんポイント）
--
-- メインクエスト（public.main_quests・public.main_quest_claims）
-- - 第1章〜第6章・48 こ。章のクエストを全部受け取ると、次の章が開く（各章の最後は、ゴールの大スポットを訪れる）
-- - 報酬はコイン（coin_transactions：reason = 'quest_reward'、ref_key = main:クエスト ID。1 回だけ）
-- - 進み具合は、これまでの記録の合計（歩数・訪問・小スポットのチェックイン・ガチャ・限定アイテムの交換）
--
-- 画面の値は frontend/src/domain/dailyMissions.ts・frontend/src/domain/mainQuests.ts と同じにする
-- =============================================================================

-- ---- テーブル ----

-- デイリークエストのミッション（category ごとに、その日は 1 つだけ出す）
create table if not exists public.daily_missions (
  mission_id text primary key,
  category text not null check (category in ('login', 'steps', 'spot', 'gacha', 'global')),
  kind text not null check (kind in ('login', 'steps', 'checkins', 'gacha', 'global_claim')),
  target integer not null check (target > 0),
  sort_order integer not null default 0
);

insert into public.daily_missions (mission_id, category, kind, target, sort_order) values
  ('login', 'login', 'login', 1, 0),
  ('steps_2000', 'steps', 'steps', 2000, 1),
  ('steps_3000', 'steps', 'steps', 3000, 2),
  ('steps_5000', 'steps', 'steps', 5000, 3),
  ('checkin_1', 'spot', 'checkins', 1, 4),
  ('checkin_2', 'spot', 'checkins', 2, 5),
  ('gacha_1', 'gacha', 'gacha', 1, 6)
  -- ('global_1', 'global', 'global_claim', 1, 7) は 027 でなくした（1 人ではむずかしいため）
on conflict (mission_id) do update set
  category = excluded.category, kind = excluded.kind, target = excluded.target, sort_order = excluded.sort_order;

-- その日のミッション（日本時間の日付ごとに 1 行）
create table if not exists public.daily_mission_sets (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  mission_date date not null,
  mission_ids text[] not null,
  created_at timestamptz not null default now(),
  primary key (user_id, mission_date)
);

-- メインクエスト
create table if not exists public.main_quests (
  quest_id text primary key,
  chapter integer not null check (chapter between 1 and 6),
  sort_order integer not null default 0,
  kind text not null check (kind in ('total_steps', 'day_steps', 'goal_days', 'visit_large', 'visit_medium', 'municipalities',
                                     'small_checkins', 'gacha_draws', 'item_exchanges', 'visit_spot')),
  target integer not null check (target > 0),
  threshold integer check (threshold > 0),
  spot_id text references public.spots (spot_id),
  reward_coins integer not null check (reward_coins > 0),
  check ((kind = 'goal_days') = (threshold is not null)),
  check ((kind = 'visit_spot') = (spot_id is not null))
);

insert into public.main_quests (quest_id, chapter, sort_order, kind, target, threshold, spot_id, reward_coins) values
  ('main_1_1', 1, 0, 'total_steps', 1000, null, null, 20),
  ('main_1_2', 1, 1, 'day_steps', 3000, null, null, 30),
  ('main_1_3', 1, 2, 'small_checkins', 1, null, null, 20),
  ('main_1_4', 1, 3, 'visit_medium', 1, null, null, 30),
  ('main_1_5', 1, 4, 'gacha_draws', 1, null, null, 20),
  ('main_1_6', 1, 5, 'total_steps', 10000, null, null, 50),
  ('main_1_7', 1, 6, 'goal_days', 3, 3000, null, 50),
  ('main_1_gate', 1, 7, 'visit_spot', 1, null, 'matsuyama_castle', 100),
  ('main_2_1', 2, 8, 'total_steps', 30000, null, null, 50),
  ('main_2_2', 2, 9, 'day_steps', 6000, null, null, 50),
  ('main_2_3', 2, 10, 'small_checkins', 5, null, null, 40),
  ('main_2_4', 2, 11, 'visit_medium', 3, null, null, 60),
  ('main_2_5', 2, 12, 'visit_large', 2, null, null, 80),
  ('main_2_6', 2, 13, 'goal_days', 3, 6000, null, 60),
  ('main_2_7', 2, 14, 'item_exchanges', 1, null, null, 50),
  ('main_2_gate', 2, 15, 'visit_spot', 1, null, 'shimonada_station', 150),
  ('main_3_1', 3, 16, 'total_steps', 80000, null, null, 80),
  ('main_3_2', 3, 17, 'day_steps', 8000, null, null, 70),
  ('main_3_3', 3, 18, 'municipalities', 3, null, null, 80),
  ('main_3_4', 3, 19, 'visit_medium', 6, null, null, 90),
  ('main_3_5', 3, 20, 'visit_large', 4, null, null, 100),
  ('main_3_6', 3, 21, 'goal_days', 5, 8000, null, 90),
  ('main_3_7', 3, 22, 'gacha_draws', 10, null, null, 60),
  ('main_3_gate', 3, 23, 'visit_spot', 1, null, 'ozu_castle', 200),
  ('main_4_1', 4, 24, 'total_steps', 150000, null, null, 100),
  ('main_4_2', 4, 25, 'day_steps', 10000, null, null, 100),
  ('main_4_3', 4, 26, 'small_checkins', 20, null, null, 80),
  ('main_4_4', 4, 27, 'municipalities', 5, null, null, 110),
  ('main_4_5', 4, 28, 'visit_large', 6, null, null, 130),
  ('main_4_6', 4, 29, 'goal_days', 5, 10000, null, 120),
  ('main_4_7', 4, 30, 'item_exchanges', 3, null, null, 100),
  ('main_4_gate', 4, 31, 'visit_spot', 1, null, 'imabari_castle', 250),
  ('main_5_1', 5, 32, 'total_steps', 300000, null, null, 150),
  ('main_5_2', 5, 33, 'day_steps', 15000, null, null, 130),
  ('main_5_3', 5, 34, 'visit_medium', 12, null, null, 150),
  ('main_5_4', 5, 35, 'municipalities', 8, null, null, 150),
  ('main_5_5', 5, 36, 'visit_large', 10, null, null, 180),
  ('main_5_6', 5, 37, 'goal_days', 10, 10000, null, 160),
  ('main_5_7', 5, 38, 'gacha_draws', 30, null, null, 100),
  ('main_5_gate', 5, 39, 'visit_spot', 1, null, 'uwajima_castle', 300),
  ('main_6_1', 6, 40, 'total_steps', 500000, null, null, 200),
  ('main_6_2', 6, 41, 'day_steps', 20000, null, null, 180),
  ('main_6_3', 6, 42, 'small_checkins', 50, null, null, 150),
  ('main_6_4', 6, 43, 'municipalities', 12, null, null, 200),
  ('main_6_5', 6, 44, 'visit_large', 15, null, null, 250),
  ('main_6_6', 6, 45, 'goal_days', 20, 10000, null, 220),
  ('main_6_7', 6, 46, 'visit_medium', 20, null, null, 220),
  ('main_6_gate', 6, 47, 'visit_spot', 1, null, 'ehime_38206_01', 500)
on conflict (quest_id) do update set
  chapter = excluded.chapter, sort_order = excluded.sort_order, kind = excluded.kind, target = excluded.target,
  threshold = excluded.threshold, spot_id = excluded.spot_id, reward_coins = excluded.reward_coins;

-- メインクエストの報酬を受け取った記録（1 回だけ）
create table if not exists public.main_quest_claims (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  quest_id text not null references public.main_quests (quest_id),
  reward_coins integer not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, quest_id)
);

-- みかんポイントの理由に daily_mission を足す（023 の内容に足した）
alter table public.mikan_point_transactions drop constraint if exists mikan_point_transactions_reason_check;
alter table public.mikan_point_transactions add constraint mikan_point_transactions_reason_check
  check (reason in ('step_reward', 'item_exchange', 'demo_grant', 'admin_adjustment', 'gacha_duplicate', 'daily_mission'));
-- 同じ日の同じミッションで 2 回付けない
create unique index if not exists mikan_point_transactions_daily_once_idx
  on public.mikan_point_transactions (user_id, ref_key) where reason = 'daily_mission';

-- 読むのは自分の行だけ。書くのは下の関数だけ
alter table public.daily_missions enable row level security;
drop policy if exists daily_missions_read on public.daily_missions;
create policy daily_missions_read on public.daily_missions for select to anon, authenticated using (true);
revoke all on table public.daily_missions from anon, authenticated;
grant select on table public.daily_missions to anon, authenticated;

alter table public.main_quests enable row level security;
drop policy if exists main_quests_read on public.main_quests;
create policy main_quests_read on public.main_quests for select to anon, authenticated using (true);
revoke all on table public.main_quests from anon, authenticated;
grant select on table public.main_quests to anon, authenticated;

alter table public.daily_mission_sets enable row level security;
drop policy if exists daily_mission_sets_own on public.daily_mission_sets;
create policy daily_mission_sets_own on public.daily_mission_sets for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.daily_mission_sets from anon, authenticated;
grant select on table public.daily_mission_sets to authenticated;

alter table public.main_quest_claims enable row level security;
drop policy if exists main_quest_claims_own on public.main_quest_claims;
create policy main_quest_claims_own on public.main_quest_claims for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.main_quest_claims from anon, authenticated;
grant select on table public.main_quest_claims to authenticated;

-- ---- デイリークエスト ----

-- その日のミッション（まだなら決める）。「アプリをひらく」＋ ほかの種類から 3 つ（種類ごとに 1 つ）
create or replace function private.daily_mission_set(p_user_id uuid)
returns text[] language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_ids text[];
begin
  select mission_ids into v_ids from public.daily_mission_sets where user_id = p_user_id and mission_date = v_today;
  if found then return v_ids; end if;
  with cats as (
    select category from (select distinct category from public.daily_missions where category <> 'login') c
     order by private.secure_random() limit 3
  ), picks as (
    select distinct on (d.category) d.mission_id, d.sort_order
      from public.daily_missions d join cats on cats.category = d.category
     order by d.category, private.secure_random()
  )
  select array['login'] || coalesce(array_agg(mission_id order by sort_order), '{}') into v_ids from picks;
  insert into public.daily_mission_sets (user_id, mission_date, mission_ids) values (p_user_id, v_today, v_ids)
  on conflict (user_id, mission_date) do nothing;
  -- 同時に決めたときは、先に入った方を使う
  select mission_ids into v_ids from public.daily_mission_sets where user_id = p_user_id and mission_date = v_today;
  return v_ids;
end;
$$;

-- DailyMissionBoard（今日のミッションと進み具合）
create or replace function private.daily_mission_board(p_user_id uuid)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_key text := private.date_key(private.jst_today());
  v_ids text[] := private.daily_mission_set(p_user_id);
  v_steps integer;
  v_checkins integer;
  v_gacha integer;
  v_global integer;
  v_progress integer;
  v_list jsonb := '[]'::jsonb;
  d public.daily_missions;
begin
  select coalesce(max(steps), 0) into v_steps from public.step_records where user_id = p_user_id and step_date = v_today;
  -- チェックイン：その日に受け取ったスポットの報酬（中・大スポットと近くのお店）
  select count(*) into v_checkins from public.spot_rewards where user_id = p_user_id and reward_date = v_today;
  select count(*) into v_gacha from public.gacha_draws
   where user_id = p_user_id and (created_at at time zone 'Asia/Tokyo')::date = v_today;
  select count(*) into v_global from public.quest_claims
   where user_id = p_user_id and (claimed_at at time zone 'Asia/Tokyo')::date = v_today;
  for d in select * from public.daily_missions where mission_id = any (v_ids) order by sort_order loop
    v_progress := case d.kind when 'login' then 1 when 'steps' then v_steps when 'checkins' then v_checkins
                              when 'gacha' then v_gacha when 'global_claim' then v_global else 0 end;
    v_list := v_list || jsonb_build_array(jsonb_build_object(
      'mission', jsonb_build_object('missionId', d.mission_id, 'kind', d.kind, 'target', d.target),
      'progress', v_progress,
      'completed', v_progress >= d.target,
      'claimed', exists (select 1 from public.mikan_point_transactions t
                          where t.user_id = p_user_id and t.reason = 'daily_mission' and t.ref_key = v_key || ':' || d.mission_id)));
  end loop;
  return jsonb_build_object(
    'date', v_key,
    'missions', v_list,
    'rewardMikanPoints', 10,
    'allClearCoins', 50,
    'allClearClaimed', exists (select 1 from public.coin_transactions
                                where user_id = p_user_id and reason = 'quest_reward' and ref_key = 'daily:' || v_key),
    'resetsOn', private.date_key(v_today + 1));
end;
$$;

create or replace function public.get_daily_missions()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  return private.daily_mission_board(private.require_uid());
end;
$$;

-- ミッションの報酬（みかんポイント 10）。4 つ全部を受け取ったら、コイン 50。判定はここで行う
create or replace function public.claim_daily_mission(p_mission_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_key text := private.date_key(private.jst_today());
  v_board jsonb;
  v_status jsonb;
  v_coins integer := 0;
begin
  perform private.lock_user(v_uid);
  v_board := private.daily_mission_board(v_uid);
  select s into v_status from jsonb_array_elements(v_board -> 'missions') s where s -> 'mission' ->> 'missionId' = p_mission_id;
  if v_status is null then perform private.fail('not_found', '今日のデイリークエストにありません。'); end if;
  if not coalesce((v_status ->> 'completed')::boolean, false) then
    perform private.fail('invalid_input', 'まだクリアしていません。');
  end if;
  if coalesce((v_status ->> 'claimed')::boolean, false) then
    perform private.fail('invalid_input', 'この報酬はもう受け取りました。');
  end if;
  perform private.add_mikan_points(v_uid, 10, 'daily_mission', v_key || ':' || p_mission_id);
  v_board := private.daily_mission_board(v_uid);
  if jsonb_array_length(v_board -> 'missions') > 0
     and not exists (select 1 from jsonb_array_elements(v_board -> 'missions') s where not (s ->> 'claimed')::boolean)
     and not (v_board ->> 'allClearClaimed')::boolean then
    perform private.add_coins(v_uid, 50, 'quest_reward', 'daily:' || v_key);
    v_coins := 50;
    v_board := private.daily_mission_board(v_uid);
  end if;
  return jsonb_build_object('mikanReward', 10, 'coinReward', v_coins, 'balance', private.balance_json(v_uid), 'board', v_board);
end;
$$;

-- いままでのログインボーナス：「アプリをひらく」を受け取る（古い画面のため。コインは付けない）
create or replace function public.claim_login_bonus()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_key text := private.date_key(private.jst_today());
  v_result jsonb;
begin
  perform private.lock_user(v_uid);
  if exists (select 1 from public.mikan_point_transactions
              where user_id = v_uid and reason = 'daily_mission' and ref_key = v_key || ':login') then
    return jsonb_build_object('granted', false, 'amount', 0, 'balance', private.balance_json(v_uid));
  end if;
  v_result := public.claim_daily_mission('login');
  return jsonb_build_object('granted', true, 'amount', 10, 'balance', v_result -> 'balance');
end;
$$;

-- PointBalance（012 の内容の、ログインボーナスを「アプリをひらく」にした）
create or replace function private.balance_json(p_user_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'balance', coalesce((select balance from public.coin_balances where user_id = p_user_id), 0),
    'mikanPoints', coalesce((select mikan_points from public.coin_balances where user_id = p_user_id), 0),
    'todayStepPoints', coalesce((select awarded_mikan_points from public.step_records
                                  where user_id = p_user_id and step_date = private.jst_today()), 0),
    'loginBonusClaimedToday', exists (select 1 from public.mikan_point_transactions
                                       where user_id = p_user_id and reason = 'daily_mission'
                                         and ref_key = private.date_key(private.jst_today()) || ':login'),
    'loginBonusAmount', 10
  );
$$;

-- ---- メインクエスト ----

-- MainQuestBoard（章と、クエストの進み具合）
create or replace function private.main_quest_board(p_user_id uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_total bigint;
  v_best integer;
  v_large integer;
  v_medium integer;
  v_munis integer;
  v_small integer;
  v_gacha integer;
  v_exchanges integer;
  v_progress bigint;
  v_quests jsonb := '[]'::jsonb;
  v_chapters jsonb := '[]'::jsonb;
  v_prev_cleared boolean := true;
  v_cleared boolean;
  q public.main_quests;
  c integer;
begin
  select coalesce(sum(steps), 0), coalesce(max(steps), 0) into v_total, v_best from public.step_records where user_id = p_user_id;
  select count(*) filter (where s.tier = 'large'), count(*) filter (where s.tier = 'medium'), count(distinct s.municipality)
    into v_large, v_medium, v_munis
    from public.visits v join public.spots s on s.spot_id = v.spot_id where v.user_id = p_user_id;
  select count(*) into v_small from public.spot_rewards where user_id = p_user_id and kind = 'small';
  select count(*) into v_gacha from public.gacha_draws where user_id = p_user_id;
  select count(*) into v_exchanges from public.mikan_point_transactions where user_id = p_user_id and reason = 'item_exchange';

  for q in select * from public.main_quests order by sort_order loop
    v_progress := case q.kind
      when 'total_steps' then v_total
      when 'day_steps' then v_best
      when 'goal_days' then (select count(*) from public.step_records where user_id = p_user_id and steps >= q.threshold)
      when 'visit_large' then v_large
      when 'visit_medium' then v_medium
      when 'municipalities' then v_munis
      when 'small_checkins' then v_small
      when 'gacha_draws' then v_gacha
      when 'item_exchanges' then v_exchanges
      when 'visit_spot' then (select count(*) from public.visits where user_id = p_user_id and spot_id = q.spot_id)
      else 0 end;
    v_quests := v_quests || jsonb_build_array(jsonb_build_object(
      'quest', jsonb_build_object('questId', q.quest_id, 'chapter', q.chapter, 'kind', q.kind, 'target', q.target, 'rewardCoins', q.reward_coins)
               || case when q.threshold is null then '{}'::jsonb else jsonb_build_object('threshold', q.threshold) end
               || case when q.spot_id is null then '{}'::jsonb else jsonb_build_object('spotId', q.spot_id) end,
      'progress', v_progress,
      'completed', v_progress >= q.target,
      'claimed', exists (select 1 from public.main_quest_claims m where m.user_id = p_user_id and m.quest_id = q.quest_id)));
  end loop;

  -- 前の章を全部受け取ったら、次の章が開く
  for c in select distinct chapter from public.main_quests order by chapter loop
    v_cleared := not exists (select 1 from public.main_quests m
                              where m.chapter = c
                                and not exists (select 1 from public.main_quest_claims k where k.user_id = p_user_id and k.quest_id = m.quest_id));
    v_chapters := v_chapters || jsonb_build_array(jsonb_build_object('chapter', c, 'unlocked', v_prev_cleared, 'cleared', v_cleared));
    v_prev_cleared := v_cleared;
  end loop;
  return jsonb_build_object('chapters', v_chapters, 'quests', v_quests);
end;
$$;

create or replace function public.get_main_quests()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  return private.main_quest_board(private.require_uid());
end;
$$;

-- 報酬（コイン）の受け取り（1 回だけ。開いていない章は受け取れない）。判定はここで行う
create or replace function public.claim_main_quest(p_quest_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  q public.main_quests;
  v_board jsonb;
  v_status jsonb;
begin
  select * into q from public.main_quests where quest_id = p_quest_id;
  if not found then perform private.fail('not_found', 'クエストが見つかりません。'); end if;
  perform private.lock_user(v_uid);
  v_board := private.main_quest_board(v_uid);
  if not coalesce((select (c ->> 'unlocked')::boolean from jsonb_array_elements(v_board -> 'chapters') c
                    where (c ->> 'chapter')::integer = q.chapter), false) then
    perform private.fail('invalid_input', 'この章はまだ開いていません。');
  end if;
  select s into v_status from jsonb_array_elements(v_board -> 'quests') s where s -> 'quest' ->> 'questId' = q.quest_id;
  if not coalesce((v_status ->> 'completed')::boolean, false) then
    perform private.fail('invalid_input', 'まだクエストを達成していません。');
  end if;
  if coalesce((v_status ->> 'claimed')::boolean, false) then
    perform private.fail('invalid_input', 'この報酬はもう受け取りました。');
  end if;
  insert into public.main_quest_claims (user_id, quest_id, reward_coins) values (v_uid, q.quest_id, q.reward_coins);
  perform private.add_coins(v_uid, q.reward_coins, 'quest_reward', 'main:' || q.quest_id);
  return jsonb_build_object('reward', q.reward_coins, 'balance', private.balance_json(v_uid), 'board', private.main_quest_board(v_uid));
end;
$$;

-- ---- データ削除（020 の内容に、デイリークエストとメインクエストを足した） ----

create or replace function private.reset_user_data(p_user_id uuid)
returns void language plpgsql volatile set search_path = '' as $$
begin
  delete from public.step_import_tokens where user_id = p_user_id;
  delete from public.character_equipment where user_id = p_user_id;
  delete from public.inventory where user_id = p_user_id;
  delete from public.coin_transactions where user_id = p_user_id;
  delete from public.mikan_point_transactions where user_id = p_user_id;
  delete from public.step_records where user_id = p_user_id;
  delete from public.gacha_draws where user_id = p_user_id;
  delete from public.visits where user_id = p_user_id;
  delete from public.spot_rewards where user_id = p_user_id;
  delete from public.friendships where p_user_id in (user_low, user_high);
  delete from public.cheers where from_user = p_user_id or to_user = p_user_id;
  -- 自分がしたブロックは消す。ほかの人が自分にしたブロックは残す（データを消しても、ブロックをすり抜けられないように）
  delete from public.user_blocks where blocker = p_user_id;
  delete from public.quest_claims where user_id = p_user_id;
  delete from public.daily_mission_sets where user_id = p_user_id;
  delete from public.main_quest_claims where user_id = p_user_id;
  delete from public.ai_quests where user_id = p_user_id;
  delete from public.activity_days where user_id = p_user_id;
  delete from public.demo_history where user_id = p_user_id;
  delete from public.characters where user_id = p_user_id;
  update public.coin_balances set balance = 0, mikan_points = 0, updated_at = pg_catalog.now() where user_id = p_user_id;
  -- フレンドID（friend_code）は変えない
  update public.profiles
     set username = 'ぼうけんしゃ', selected_region = '38', ehime_ranking_opt_in = true, title_id = 'mikan_novice',
         daily_goal = 6000, onboarded = false, reduce_gacha_effects = false, cheers_seen_at = null, updated_at = pg_catalog.now()
   where user_id = p_user_id;
  perform private.init_user_data(p_user_id);
end;
$$;

-- ---- 権限 ----

revoke all on function public.get_daily_missions() from public, anon, authenticated;
revoke all on function public.claim_daily_mission(text) from public, anon, authenticated;
revoke all on function public.get_main_quests() from public, anon, authenticated;
revoke all on function public.claim_main_quest(text) from public, anon, authenticated;
revoke all on function public.claim_login_bonus() from public, anon, authenticated;
grant execute on function public.get_daily_missions() to authenticated;
grant execute on function public.claim_daily_mission(text) to authenticated;
grant execute on function public.get_main_quests() to authenticated;
grant execute on function public.claim_main_quest(text) to authenticated;
grant execute on function public.claim_login_bonus() to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
