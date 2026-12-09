-- =============================================================================
-- EhimeWalk：019 フレンド機能の応援・ブロック・名前の修正・本当の順位（2026-12-09 決定）。018 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- 1. 届いた応援を見られる：get_friends に receivedCheers（直近 7 日・30 件まで）と unseenCheers を足す。
--    mark_cheers_seen で「ここまで見た」を記録する（profiles.cheers_seen_at。どの端末で開いても同じ）
-- 2. 応援の今日の回数：フレンドごとに cheersToday、上限は cheerLimit（3。send_cheer と同じ）
-- 3. ブロック（block_user・unblock_user）
--    - ブロックすると、フレンドと申請中の状態はなくなる。その後は、お互いに申請も応援も送れない
--    - ブロックした相手は、自分のランキングと届いた応援に出ない。検索すると relation = 'blocked'
--    - ブロックされた側には知らせない（検索しても「見つかりません」、申請しても「見つかりません」）
-- 4. 管理者が不適切な名前を直す（admin_rename_user）。直した名前は、本人が次に変えるまで残る
-- 5. ランキングの順位：上位 100 人の外でも、本当の順位を referenceRank で返す
-- 6. 下のメニューのしるし：get_social_badge（届いた申請の数・まだ見ていない応援の数）
--
-- 015 を実行し直したときは、そのあとに 019 も実行し直す（データ削除の private.reset_user_data を 019 で上書きするため）
-- =============================================================================

-- ---- テーブル ----

-- ブロック（blocker が blocked をブロックしている）。画面からは直接読めない（RPC だけが読み書きする）
create table if not exists public.user_blocks (
  blocker uuid not null references public.profiles (user_id) on delete cascade,
  blocked uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked);
alter table public.user_blocks enable row level security;
revoke all on table public.user_blocks from public, anon, authenticated;

-- 届いた応援を、どこまで見たか
alter table public.profiles add column if not exists cheers_seen_at timestamptz;
create index if not exists cheers_to_created_idx on public.cheers (to_user, created_at desc);

-- ---- 内部の関数 ----

-- p_me が p_other をブロックしているか
create or replace function private.blocks(p_me uuid, p_other uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.user_blocks where blocker = p_me and blocked = p_other);
$$;

-- 相手との関係：self / blocked / friend / pending_sent / pending_received / none（001 の内容に blocked を足した）
create or replace function private.relation(p_me uuid, p_other uuid)
returns text language sql stable set search_path = '' as $$
  select case
    when p_me = p_other then 'self'
    when private.blocks(p_me, p_other) then 'blocked'
    else coalesce((
      select case when f.status = 'accepted' then 'friend'
                  when f.requested_by = p_me then 'pending_sent'
                  else 'pending_received' end
        from public.friendships f
       where f.user_low = least(p_me, p_other) and f.user_high = greatest(p_me, p_other)
    ), 'none')
  end;
$$;

-- まだ見ていない応援の数（直近 7 日。ブロックした相手からの応援は数えない）
create or replace function private.unseen_cheers(p_me uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer
    from public.cheers c
   where c.to_user = p_me
     and c.created_at >= pg_catalog.now() - interval '7 days'
     and c.created_at > coalesce((select cheers_seen_at from public.profiles where user_id = p_me), '-infinity'::timestamptz)
     and not private.blocks(p_me, c.from_user);
$$;

-- FriendsData（001 の内容に cheersToday・cheerLimit・receivedCheers・unseenCheers・blocked を足した）
create or replace function private.friends_json(p_me uuid)
returns jsonb language sql stable set search_path = '' as $$
  with rel as (
    select case when f.user_low = p_me then f.user_high else f.user_low end as other_id,
           case when f.status = 'accepted' then 'friend'
                when f.requested_by = p_me then 'pending_sent'
                else 'pending_received' end as relation,
           coalesce(f.responded_at, f.created_at) as since
      from public.friendships f
     where p_me in (f.user_low, f.user_high)
  ), entries as (
    select r.relation, r.since,
           case when r.relation = 'friend' then private.weekly_steps(r.other_id, 'web') end as weekly_steps,
           private.public_user_json(r.other_id)
             || jsonb_build_object(
                  'weeklySteps', case when r.relation = 'friend' then private.weekly_steps(r.other_id, 'web') end,
                  'relation', r.relation,
                  'since', private.iso(r.since),
                  'cheersSent', (select count(*) from public.cheers c where c.from_user = p_me and c.to_user = r.other_id),
                  'cheersToday', (select count(*) from public.cheers c
                                   where c.from_user = p_me and c.to_user = r.other_id and c.cheer_date = private.jst_today()),
                  'isSample', false
                ) as entry
      from rel r
  ), received as (
    select c.cheer_id, c.from_user, c.reaction, c.created_at
      from public.cheers c
     where c.to_user = p_me
       and c.created_at >= pg_catalog.now() - interval '7 days'
       and not private.blocks(p_me, c.from_user)
     -- 同じ時刻なら、あとから記録した方を新しいとする
     order by c.created_at desc, c.cheer_id desc
     limit 30
  )
  select jsonb_build_object(
    'myFriendCode', me.friend_code,
    'friends', coalesce((select jsonb_agg(entry order by weekly_steps desc nulls last, since desc) from entries where relation = 'friend'), '[]'::jsonb),
    'incoming', coalesce((select jsonb_agg(entry order by since desc) from entries where relation = 'pending_received'), '[]'::jsonb),
    'outgoing', coalesce((select jsonb_agg(entry order by since desc) from entries where relation = 'pending_sent'), '[]'::jsonb),
    'limit', 100,
    'cheerLimit', 3,
    'sampleCodes', '[]'::jsonb,
    'receivedCheers', coalesce((
      select jsonb_agg(jsonb_build_object(
               'cheerId', r.cheer_id::text,
               'fromUserId', r.from_user,
               'fromUsername', p.username,
               'reaction', r.reaction,
               'sentAt', private.iso(r.created_at),
               'seen', r.created_at <= coalesce(me.cheers_seen_at, '-infinity'::timestamptz)
             ) order by r.created_at desc, r.cheer_id desc)
        from received r join public.profiles p on p.user_id = r.from_user
    ), '[]'::jsonb),
    'unseenCheers', private.unseen_cheers(p_me),
    'blocked', coalesce((
      select jsonb_agg(private.public_user_json(b.blocked) || jsonb_build_object('blockedAt', private.iso(b.created_at))
                       order by b.created_at desc)
        from public.user_blocks b where b.blocker = p_me
    ), '[]'::jsonb)
  )
  from public.profiles me where me.user_id = p_me;
$$;

-- ランキングの対象（ブロックした相手は入れない）と、その週の歩数
create or replace function private.ranking_pool(p_uid uuid, p_scope text, p_mode text)
returns table (ranked_user uuid, ranked_weekly integer) language sql stable set search_path = '' as $$
  with candidates as (
    select p.user_id
      from public.profiles p
     where p.onboarded and not p.is_demo
       and (p_scope <> 'ehime' or (p.ehime_ranking_opt_in and p.selected_region = '38'))
       and (p_scope <> 'friends' or p.user_id = p_uid or exists (
             select 1 from public.friendships f
              where f.status = 'accepted' and f.user_low = least(p_uid, p.user_id) and f.user_high = greatest(p_uid, p.user_id)))
       and not private.blocks(p_uid, p.user_id)
  ), sums as (
    select c.user_id,
           count(s.step_date) as records,
           count(s.step_date) filter (where s.verification = 'trusted') as trusted_days,
           count(s.step_date) filter (where s.verification = 'excluded') as excluded_days,
           coalesce(sum(s.steps) filter (where s.verification = 'trusted' or (p_mode = 'web' and s.verification = 'pending')), 0)::integer as weekly
      from candidates c
      left join public.step_records s
        on s.user_id = c.user_id and s.step_date between private.week_start(private.jst_today()) and private.jst_today()
     group by c.user_id
  )
  select sm.user_id, sm.weekly
    from sums sm
   where (p_mode = 'official' and sm.records > 0 and sm.trusted_days = sm.records)
      or (p_mode = 'web' and sm.excluded_days = 0);
$$;

-- データ削除（015 の内容に、ブロックと応援を見た記録を足した）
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

-- ---- 利用者が呼ぶ関数 ----

-- FriendCandidate（見つからなければ null）。自分をブロックしている相手も null（ブロックされたことを知らせない）
create or replace function public.find_user_by_friend_code(p_friend_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_code text := private.normalize_friend_code(p_friend_code);
  v_other uuid;
begin
  if v_code !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' then
    perform private.fail('invalid_input', 'フレンドIDは英数字8文字で入力してください。');
  end if;
  select user_id into v_other from public.profiles where friend_code = v_code;
  if not found then return null; end if;
  if v_other <> v_uid and private.blocks(v_other, v_uid) then return null; end if;
  return private.public_user_json(v_other) || jsonb_build_object('relation', private.relation(v_uid, v_other));
end;
$$;

-- フレンド申請（003 の内容に、ブロックの確認を足した）
create or replace function public.send_friend_request(p_friend_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_code text := private.normalize_friend_code(p_friend_code);
  v_other uuid;
  v_other_demo boolean;
  f public.friendships;
begin
  if v_code !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' then
    perform private.fail('invalid_input', 'フレンドIDは英数字8文字で入力してください。');
  end if;
  select user_id, is_demo into v_other, v_other_demo from public.profiles where friend_code = v_code;
  if not found then perform private.fail('not_found', 'このフレンドIDのユーザーは見つかりませんでした。'); end if;
  if v_other = v_uid then perform private.fail('invalid_input', '自分のフレンドIDです。'); end if;
  -- 相手にブロックされているときは、いないのと同じに見せる
  if private.blocks(v_other, v_uid) then perform private.fail('not_found', 'このフレンドIDのユーザーは見つかりませんでした。'); end if;
  if private.blocks(v_uid, v_other) then
    perform private.fail('invalid_input', 'ブロック中のユーザーです。ブロックを解除してから申請してください。');
  end if;

  -- 2 人の組ごとのロック（お互いに同時に申請しても 1 行になる）
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(v_uid, v_other)::text || greatest(v_uid, v_other)::text, 0));
  select * into f from public.friendships where user_low = least(v_uid, v_other) and user_high = greatest(v_uid, v_other);
  if found and f.status = 'accepted' then
    perform private.fail('invalid_input', 'すでにフレンドです。');
  elsif found and (f.requested_by = v_other or v_other_demo) then
    if (select count(*) from public.friendships where v_uid in (user_low, user_high) and status = 'accepted') >= 100
       or (not v_other_demo and (select count(*) from public.friendships where v_other in (user_low, user_high) and status = 'accepted') >= 100) then
      perform private.fail('invalid_input', 'フレンドは100人までです。');
    end if;
    update public.friendships set status = 'accepted', responded_at = pg_catalog.now()
     where user_low = f.user_low and user_high = f.user_high;
  elsif not found then
    if (select count(*) from public.friendships
         where v_uid in (user_low, user_high) and (status = 'accepted' or requested_by = v_uid)) >= 100 then
      perform private.fail('invalid_input', 'フレンドと申請中の人数は100人までです。');
    end if;
    insert into public.friendships (user_low, user_high, requested_by, status, responded_at)
    values (least(v_uid, v_other), greatest(v_uid, v_other), v_uid,
            case when v_other_demo then 'accepted'::public.friendship_status else 'pending'::public.friendship_status end,
            case when v_other_demo then pg_catalog.now() end);
  end if;
  -- 自分が申請中の場合は何もしない
  return private.friends_json(v_uid);
end;
$$;

-- ブロック。フレンド・申請中の状態はなくす。FriendsData を返す
create or replace function public.block_user(p_user_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  if p_user_id is null or p_user_id = v_uid or not exists (select 1 from public.profiles where user_id = p_user_id) then
    perform private.fail('not_found', 'ユーザーが見つかりません。');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(v_uid, p_user_id)::text || greatest(v_uid, p_user_id)::text, 0));
  if not private.blocks(v_uid, p_user_id) and (select count(*) from public.user_blocks where blocker = v_uid) >= 500 then
    perform private.fail('invalid_input', 'ブロックできるのは500人までです。');
  end if;
  delete from public.friendships where user_low = least(v_uid, p_user_id) and user_high = greatest(v_uid, p_user_id);
  insert into public.user_blocks (blocker, blocked) values (v_uid, p_user_id) on conflict do nothing;
  return private.friends_json(v_uid);
end;
$$;

-- ブロックの解除。FriendsData を返す（フレンドには戻らない。もう一度申請する）
create or replace function public.unblock_user(p_user_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  delete from public.user_blocks where blocker = v_uid and blocked = p_user_id;
  return private.friends_json(v_uid);
end;
$$;

-- 届いた応援を、いまの時刻まで見たことにする
create or replace function public.mark_cheers_seen()
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  update public.profiles set cheers_seen_at = pg_catalog.now() where user_id = v_uid;
end;
$$;

-- 下のメニューのしるし（届いた申請の数・まだ見ていない応援の数）
create or replace function public.get_social_badge()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
begin
  return jsonb_build_object(
    'incomingRequests', (select count(*) from public.friendships
                          where v_uid in (user_low, user_high) and status = 'pending' and requested_by <> v_uid),
    'unseenCheers', private.unseen_cheers(v_uid)
  );
end;
$$;

-- ランキング（001 の内容から、対象の計算を private.ranking_pool に分け、ブロックした相手を外し、
-- referenceRank を上位 100 人の外でも本当の順位にした）
create or replace function public.get_ranking(p_scope text, p_mode text default 'web')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_today date := private.jst_today();
  v_week date := private.week_start(private.jst_today());
  v_me public.profiles;
  v_entries jsonb;
  v_total integer;
  v_ranked integer;
  v_records integer;
  v_trusted integer;
  v_excluded integer;
  v_opted_out boolean;
  v_eligible boolean;
  v_reason text;
  v_ref_rank integer;
begin
  if p_scope is null or p_scope not in ('all', 'ehime', 'friends') then
    perform private.fail('invalid_input', 'ランキングの種類が正しくありません。');
  end if;
  if p_mode is null or p_mode not in ('web', 'official') then
    perform private.fail('invalid_input', 'ランキングの種類が正しくありません。');
  end if;
  select * into v_me from public.profiles where user_id = v_uid;

  with shown as (
    select pl.ranked_user, pl.ranked_weekly, rank() over (order by pl.ranked_weekly desc) as rnk
      from private.ranking_pool(v_uid, p_scope, p_mode) pl
     where pl.ranked_weekly > 0 or p_scope = 'friends'
     order by pl.ranked_weekly desc, pl.ranked_user
     limit 100
  )
  select coalesce(jsonb_agg(
           private.public_user_json(sh.ranked_user)
             || jsonb_build_object('rank', sh.rnk, 'weeklySteps', sh.ranked_weekly, 'isMe', sh.ranked_user = v_uid, 'isSample', false)
           order by sh.rnk, sh.ranked_user), '[]'::jsonb)
    into v_entries
    from shown sh;

  -- 自分の状況
  select count(*), count(*) filter (where verification = 'trusted'), count(*) filter (where verification = 'excluded'),
         coalesce(sum(steps), 0)::integer
    into v_records, v_trusted, v_excluded, v_total
    from public.step_records where user_id = v_uid and step_date between v_week and v_today;
  v_ranked := private.weekly_steps(v_uid, p_mode);
  v_opted_out := p_scope = 'ehime' and not v_me.ehime_ranking_opt_in;
  v_eligible := v_me.onboarded and not v_me.is_demo and not v_opted_out
                and ((p_mode = 'official' and v_records > 0 and v_trusted = v_records) or (p_mode = 'web' and v_excluded = 0));
  v_reason := case
    when v_eligible then null
    when v_opted_out then 'not_opted_in'
    when v_me.is_demo or v_excluded > 0 then 'demo_data'
    else 'unverified' end;
  -- 本当の順位：自分より歩数が多い人の数 + 1（上位 100 人の外でも数える）。対象外なら、自分の歩数を入れたときの順位
  select 1 + count(*) into v_ref_rank
    from private.ranking_pool(v_uid, p_scope, p_mode) pl
   where pl.ranked_user <> v_uid
     and (pl.ranked_weekly > 0 or p_scope = 'friends')
     and pl.ranked_weekly > case when v_eligible then v_ranked else v_total end;

  return jsonb_build_object(
    'scope', p_scope,
    'mode', p_mode,
    'weekStart', private.date_key(v_week),
    'entries', v_entries,
    'me', jsonb_build_object('weeklySteps', v_total, 'rankedSteps', v_ranked, 'eligible', v_eligible, 'referenceRank', v_ref_rank)
          || case when v_reason is null then '{}'::jsonb else jsonb_build_object('excludedReason', v_reason) end
  );
end;
$$;

-- ---- 管理者 ----

-- 不適切な名前を直す（フレンドIDで指定）。直した名前は、本人が次に変えるまで残る。admin_find_user と同じ形を返す
create or replace function public.admin_rename_user(p_friend_code text, p_username text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_code text := pg_catalog.upper(pg_catalog.replace(pg_catalog.btrim(coalesce(p_friend_code, '')), '-', ''));
  v_name text := pg_catalog.btrim(coalesce(p_username, ''));
  v_target uuid;
begin
  perform private.require_admin(v_uid);
  if char_length(v_name) = 0 then perform private.fail('invalid_input', '新しいユーザー名を入力してください。'); end if;
  if char_length(v_name) > 12 then perform private.fail('invalid_input', 'ユーザー名は12文字以内で入力してください。'); end if;
  if private.is_admin_name(v_name) or private.is_admin_passphrase(v_name) then
    perform private.fail('invalid_input', 'このユーザー名は使えません。');
  end if;
  select user_id into v_target from public.profiles where friend_code = v_code;
  if not found then perform private.fail('not_found', 'このフレンドIDの利用者は見つかりませんでした。'); end if;
  if v_target <> v_uid and private.is_admin(v_target) then
    perform private.fail('invalid_input', 'ほかの管理者の名前は変えられません。');
  end if;
  perform private.lock_user(v_target);
  update public.profiles set username = v_name, updated_at = pg_catalog.now() where user_id = v_target;
  return public.admin_find_user(v_code);
end;
$$;

-- ---- 権限 ----
revoke all on function public.find_user_by_friend_code(text) from public, anon, authenticated;
grant execute on function public.find_user_by_friend_code(text) to authenticated;
revoke all on function public.send_friend_request(text) from public, anon, authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
revoke all on function public.block_user(uuid) from public, anon, authenticated;
grant execute on function public.block_user(uuid) to authenticated;
revoke all on function public.unblock_user(uuid) from public, anon, authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
revoke all on function public.mark_cheers_seen() from public, anon, authenticated;
grant execute on function public.mark_cheers_seen() to authenticated;
revoke all on function public.get_social_badge() from public, anon, authenticated;
grant execute on function public.get_social_badge() to authenticated;
revoke all on function public.get_ranking(text, text) from public, anon, authenticated;
grant execute on function public.get_ranking(text, text) to authenticated;
revoke all on function public.admin_rename_user(text, text) from public, anon, authenticated;
grant execute on function public.admin_rename_user(text, text) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
