-- =============================================================================
-- EhimeWalk：018 名前とユーザー名で、管理者・テスト用のアカウントになる（2026-12-09 決定）。017 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- 1. 管理者：キャラクターの名前を「admin」、ユーザー名を「合言葉」にする
--    - 合言葉は SQL Editor で作る（推測されないよう、12 文字をランダムに作る。自分では決めない）
--        select public.admin_new_passphrase();          -- 新しい合言葉を作って表示する（前の合言葉は使えなくなる）
--        select public.admin_new_passphrase(false);     -- 合言葉を使えなくする（名前で管理者になれなくする）
--    - 合言葉はハッシュだけを残す。ユーザー名には「admin」と保存する（合言葉はどこにも残らない）
--    - 名前が「admin」で合言葉が違うときは、エラーにする（打ち間違えた合言葉をユーザー名に残さない）
--    - 管理者でない人は、キャラクターの名前・ユーザー名を「admin」にできない
-- 2. テスト用のアカウント：キャラクターの名前とユーザー名を、どちらも「demo」か「デモ」にする
--    - テスト用の操作（コイン・歩数の追加、現地にいるものとしてのチェックイン、発表用データ）が使える。自分のアカウントだけに効く
--    - ランキング・集計に入らない（is_demo）。管理者ツールの集計と利用者を調べる、ABCD-2345 を自分にする、は使えない
--    - いちどなったら、名前を変えてもテスト用のまま（発表用データでも名前が変わるため）。戻すときは SQL Editor で
--        update public.profiles set is_tester = false, is_demo = (friend_code = 'ABCD2345') where friend_code = 'XXXX0000';
-- - 名前の大文字・小文字、全角・半角は区別しない（ＡＤＭＩＮ も admin）
-- - SQL Editor の admin_grant（017）も、これまでどおり使える
-- =============================================================================

alter table public.profiles add column if not exists is_tester boolean not null default false;
-- 017 を実行し直すと is_demo が戻るので、テスト用のアカウントはここで直す
update public.profiles set is_demo = true, updated_at = pg_catalog.now() where is_tester and not is_demo;

-- 合言葉（1 行だけ。ハッシュと salt だけを残す）
create table if not exists private.admin_passphrase (
  id boolean primary key default true check (id),
  salt text not null,
  hash text not null,
  created_at timestamptz not null default pg_catalog.now()
);
revoke all on private.admin_passphrase from public, anon, authenticated;

-- ---- 名前の判定 ----
-- 大文字・小文字、全角・半角、前後の空白をそろえる
create or replace function private.role_name(p text)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.lower(pg_catalog.btrim(pg_catalog.normalize(coalesce(p, ''), 'NFKC')));
$$;

create or replace function private.is_admin_name(p text)
returns boolean language sql immutable set search_path = '' as $$
  select private.role_name(p) = 'admin';
$$;

create or replace function private.is_tester_name(p text)
returns boolean language sql immutable set search_path = '' as $$
  select private.role_name(p) in ('demo', 'デモ');
$$;

-- 合言葉は大文字にそろえ、空白を除いてくらべる（スマホで打ちやすいように。ユーザー名は 12 文字までなので、区切りは入れない）
create or replace function private.normalize_passphrase(p text)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.upper(pg_catalog.regexp_replace(pg_catalog.normalize(coalesce(p, ''), 'NFKC'), '\s', '', 'g'));
$$;

create or replace function private.passphrase_hash(p_salt text, p_phrase text)
returns text language sql immutable set search_path = '' as $$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_salt || ':' || p_phrase, 'UTF8')), 'hex');
$$;

create or replace function private.is_admin_passphrase(p text)
returns boolean language sql stable set search_path = '' as $$
  select char_length(private.normalize_passphrase(p)) >= 12
     and coalesce((select private.passphrase_hash(a.salt, private.normalize_passphrase(p)) = a.hash
                     from private.admin_passphrase a where a.id), false);
$$;

-- ---- 合言葉を作る（SQL Editor・service_role だけ）。作った合言葉は、このときに 1 回だけ表示する ----
create or replace function public.admin_new_passphrase(p_enable boolean default true)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  -- フレンドIDと同じ、見まちがえにくい 32 文字（I・O・0・1 を使わない）
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_phrase text := '';
  v_byte integer;
  i integer;
begin
  delete from private.admin_passphrase where id;
  if not coalesce(p_enable, true) then
    return '合言葉を使えなくしました（名前で管理者になれません。いまの管理者はそのまま）';
  end if;
  for i in 1..12 loop
    -- gen_random_uuid の最初の 1 バイトは乱数（256 は 32 で割り切れるので、文字に偏りが出ない）
    v_byte := pg_catalog.get_byte(pg_catalog.decode(pg_catalog.substr(pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 2), 'hex'), 0);
    v_phrase := v_phrase || pg_catalog.substr(v_alphabet, (v_byte % 32) + 1, 1);
  end loop;
  insert into private.admin_passphrase (id, salt, hash)
  select true, s, private.passphrase_hash(s, v_phrase) from (select pg_catalog.gen_random_uuid()::text) t(s);
  return v_phrase;
end;
$$;

-- ---- 名前とユーザー名から、なるアカウントを決める。保存するユーザー名を返す（管理者になるときは 'admin'） ----
create or replace function private.apply_name_role(p_uid uuid, p_name text, p_username text)
returns text language plpgsql volatile set search_path = '' as $$
declare
  v_admin boolean;
  v_tester boolean;
begin
  select is_admin, is_tester into v_admin, v_tester from public.profiles where user_id = p_uid;
  if v_admin then
    -- 管理者は名前の決まりの外（やめるのは SQL Editor の admin_grant だけ）。合言葉はユーザー名に残さない
    if private.is_admin_passphrase(p_username) then return 'admin'; end if;
    return p_username;
  end if;
  if private.is_admin_name(p_name) then
    if not private.is_admin_passphrase(p_username) then
      perform private.fail('invalid_input', 'キャラクターの名前「admin」は使えません。');
    end if;
    update public.profiles set is_admin = true, is_demo = true, updated_at = pg_catalog.now() where user_id = p_uid;
    return 'admin';
  end if;
  if private.is_admin_name(p_username) or private.is_admin_passphrase(p_username) then
    perform private.fail('invalid_input', 'このユーザー名は使えません。');
  end if;
  if not v_tester and private.is_tester_name(p_name) and private.is_tester_name(p_username) then
    update public.profiles set is_tester = true, is_demo = true, updated_at = pg_catalog.now() where user_id = p_uid;
  end if;
  return p_username;
end;
$$;

-- テスト用の操作（001 の require_demo）：管理者とテスト用のアカウント
create or replace function private.require_demo(p_user_id uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if not coalesce((select is_admin or is_tester from public.profiles where user_id = p_user_id), false) then
    perform private.fail('demo_unavailable', 'この操作は、管理者とテスト用のアカウントだけが使えます。');
  end if;
end;
$$;

-- 画面に渡すプロフィール（017 の内容に isTester を足す）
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
    'isTester', p.is_tester,
    'createdAt', private.iso(p.created_at)
  )
  from public.profiles p where p.user_id = p_user_id;
$$;

-- キャラクター作成（1 アカウント 1 回）。017 の内容に、名前とユーザー名の決まり（apply_name_role）を足した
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
  v_username := private.apply_name_role(v_uid, v_name, v_username);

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

-- ProfilePatch：username / dailyGoal / ehimeRankingOptIn / reduceGachaEffects / titleId（001 の内容）
-- characterName は保存しない。ユーザー名と一緒に送られたら、名前の決まりの判定にだけ使う（名前は update_character で保存する）
create or replace function public.update_profile(p_patch jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_username text;
  v_name text;
  v_goal numeric;
  v_title_ok boolean;
begin
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    perform private.fail('invalid_input', '変更内容が正しくありません。');
  end if;
  perform private.lock_user(v_uid);

  if p_patch ? 'username' then
    if jsonb_typeof(p_patch -> 'username') <> 'string' then perform private.fail('invalid_input', 'ユーザー名を入力してください。'); end if;
    v_username := pg_catalog.btrim(p_patch ->> 'username');
    if char_length(v_username) = 0 then perform private.fail('invalid_input', 'ユーザー名を入力してください。'); end if;
    if char_length(v_username) > 12 then perform private.fail('invalid_input', 'ユーザー名は12文字以内で入力してください。'); end if;
    if jsonb_typeof(p_patch -> 'characterName') = 'string' then
      v_name := pg_catalog.btrim(p_patch ->> 'characterName');
    else
      select name into v_name from public.characters where user_id = v_uid;
    end if;
    v_username := private.apply_name_role(v_uid, v_name, v_username);
    update public.profiles set username = v_username where user_id = v_uid;
  end if;
  if p_patch ? 'dailyGoal' then
    if jsonb_typeof(p_patch -> 'dailyGoal') <> 'number' then perform private.fail('invalid_input', '目標は1,000〜20,000歩の範囲で設定してください。'); end if;
    v_goal := (p_patch ->> 'dailyGoal')::numeric;
    if v_goal <> trunc(v_goal) or v_goal < 1000 or v_goal > 20000 then
      perform private.fail('invalid_input', '目標は1,000〜20,000歩の範囲で設定してください。');
    end if;
    update public.profiles set daily_goal = v_goal::integer where user_id = v_uid;
  end if;
  if p_patch ? 'ehimeRankingOptIn' then
    update public.profiles set ehime_ranking_opt_in = (p_patch -> 'ehimeRankingOptIn') = 'true'::jsonb where user_id = v_uid;
  end if;
  if p_patch ? 'reduceGachaEffects' then
    update public.profiles set reduce_gacha_effects = (p_patch -> 'reduceGachaEffects') = 'true'::jsonb where user_id = v_uid;
  end if;
  if p_patch ? 'titleId' then
    select coalesce((t ->> 'unlocked')::boolean, false) into v_title_ok
      from jsonb_array_elements(private.titles_json(v_uid)) t where t ->> 'titleId' = p_patch ->> 'titleId';
    if not coalesce(v_title_ok, false) then perform private.fail('invalid_input', 'まだ獲得していない称号です。'); end if;
    update public.profiles set title_id = p_patch ->> 'titleId' where user_id = v_uid;
  end if;
  update public.profiles set updated_at = pg_catalog.now() where user_id = v_uid;
  return private.session_json(v_uid);
end;
$$;

-- CharacterPatch：name / appearance（001 の内容に、管理者でなければ名前を「admin」にできない、を足した）
create or replace function public.update_character(p_patch jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_name text;
  v_a jsonb;
begin
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    perform private.fail('invalid_input', '変更内容が正しくありません。');
  end if;
  if p_patch ? 'name' then
    v_name := pg_catalog.btrim(coalesce(p_patch ->> 'name', ''));
    if char_length(v_name) = 0 then perform private.fail('invalid_input', 'キャラクターの名前を入力してください。'); end if;
    if char_length(v_name) > 12 then perform private.fail('invalid_input', 'キャラクターの名前は12文字以内で入力してください。'); end if;
    if private.is_admin_name(v_name) and not private.is_admin(v_uid) then
      perform private.fail('invalid_input', 'キャラクターの名前「admin」は使えません。');
    end if;
    update public.characters set name = v_name where user_id = v_uid;
  end if;
  if p_patch ? 'appearance' then
    v_a := p_patch -> 'appearance';
    if jsonb_typeof(v_a) <> 'object'
       or (v_a ? 'hairStyle' and coalesce(v_a ->> 'hairStyle', '') not in ('short', 'bob', 'long'))
       or (v_a ? 'hairColor' and coalesce(v_a ->> 'hairColor', '') not in ('black', 'brown', 'mikan', 'blonde', 'seto', 'pink'))
       or (v_a ? 'skinTone' and coalesce(v_a ->> 'skinTone', '') not in ('light', 'medium', 'tan', 'deep'))
       or (v_a ? 'eyeColor' and coalesce(v_a ->> 'eyeColor', '') not in ('brown', 'black', 'blue', 'green')) then
      perform private.fail('invalid_input', '選べない外見が指定されました。');
    end if;
    update public.characters
       set hair_style = coalesce(v_a ->> 'hairStyle', hair_style), hair_color = coalesce(v_a ->> 'hairColor', hair_color),
           skin_tone = coalesce(v_a ->> 'skinTone', skin_tone), eye_color = coalesce(v_a ->> 'eyeColor', eye_color)
     where user_id = v_uid;
  end if;
  update public.characters set updated_at = pg_catalog.now() where user_id = v_uid;
  return private.character_json(v_uid);
end;
$$;

-- 管理者にする・やめる（017 の内容。やめるときに、テスト用のアカウントは is_demo を残す）
create or replace function public.admin_grant(p_friend_code text, p_admin boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_code text := pg_catalog.upper(pg_catalog.replace(pg_catalog.btrim(coalesce(p_friend_code, '')), '-', ''));
  v_uid uuid;
begin
  select user_id into v_uid from public.profiles where friend_code = v_code;
  if v_uid is null then perform private.fail('not_found', 'そのフレンドIDのアカウントはありません。'); end if;
  update public.profiles
     set is_admin = coalesce(p_admin, true),
         is_demo = case when coalesce(p_admin, true) then true else (is_tester or friend_code = private.demo_friend_code()) end,
         updated_at = pg_catalog.now()
   where user_id = v_uid;
  return jsonb_build_object('friendCode', v_code, 'isAdmin', coalesce(p_admin, true));
end;
$$;

-- 管理者：ABCD-2345 を自分にする（017 の内容。前の持ち主がテスト用のアカウントなら is_demo を残す）
create or replace function public.admin_take_presenter_code()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_holder uuid;
begin
  perform private.require_admin(v_uid);
  select user_id into v_holder from public.profiles where friend_code = private.demo_friend_code();
  perform private.assign_demo_account(v_uid);
  if v_holder is not null and v_holder <> v_uid then
    update public.profiles set is_demo = false, updated_at = pg_catalog.now()
     where user_id = v_holder and not is_admin and not is_tester;
  end if;
  return private.session_json(v_uid);
end;
$$;

-- ---- 権限 ----
revoke all on function public.admin_new_passphrase(boolean) from public, anon, authenticated;
grant execute on function public.admin_new_passphrase(boolean) to service_role;
revoke all on function public.admin_grant(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_grant(text, boolean) to service_role;
revoke all on function public.admin_take_presenter_code() from public, anon, authenticated;
grant execute on function public.admin_take_presenter_code() to authenticated;
revoke all on function public.complete_onboarding(text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.complete_onboarding(text, text, jsonb, text, text) to authenticated;
revoke all on function public.update_profile(jsonb) from public, anon, authenticated;
grant execute on function public.update_profile(jsonb) to authenticated;
revoke all on function public.update_character(jsonb) from public, anon, authenticated;
grant execute on function public.update_character(jsonb) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
