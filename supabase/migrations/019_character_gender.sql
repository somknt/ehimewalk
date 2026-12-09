-- =============================================================================
-- EhimeWalk：019 キャラクターの性別（男の子・女の子）。018 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- - characters.gender（'boy' / 'girl'）。いまのキャラクターは男の子（'boy'）にする（マイページで変えられる）
-- - キャラクター作成（complete_onboarding）と、見た目の変更（update_character）で性別を受け取る。
--   性別を送らない古い画面からのキャラクター作成は、男の子にする
-- - 画面に渡すキャラクター（character_json）に gender を足す
-- =============================================================================

alter table public.characters add column if not exists gender text not null default 'boy';
do $$
begin
  alter table public.characters add constraint characters_gender_check check (gender in ('boy', 'girl'));
exception when duplicate_object then null;
end $$;

-- 画面に渡すキャラクター（001 の内容に gender を足す）
create or replace function private.character_json(p_user_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'name', c.name,
    'appearance', jsonb_build_object('gender', c.gender, 'hairStyle', c.hair_style, 'hairColor', c.hair_color,
                                     'skinTone', c.skin_tone, 'eyeColor', c.eye_color),
    'equipped', coalesce((select jsonb_object_agg(e.slot::text, e.item_id) from public.character_equipment e where e.user_id = p_user_id), '{}'::jsonb)
  )
  from public.characters c where c.user_id = p_user_id;
$$;

-- キャラクター作成（1 アカウント 1 回）。018 の内容に、性別を足した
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
     or coalesce(p_appearance ->> 'gender', 'boy') not in ('boy', 'girl')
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
     set name = v_name, gender = coalesce(p_appearance ->> 'gender', 'boy'),
         hair_style = p_appearance ->> 'hairStyle', hair_color = p_appearance ->> 'hairColor',
         skin_tone = p_appearance ->> 'skinTone', eye_color = p_appearance ->> 'eyeColor', updated_at = pg_catalog.now()
   where user_id = v_uid;
  update public.profiles set username = v_username, onboarded = true, updated_at = pg_catalog.now() where user_id = v_uid;
  return private.session_json(v_uid);
end;
$$;

-- CharacterPatch：name / appearance（018 の内容に、性別を足した）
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
       or (v_a ? 'gender' and coalesce(v_a ->> 'gender', '') not in ('boy', 'girl'))
       or (v_a ? 'hairStyle' and coalesce(v_a ->> 'hairStyle', '') not in ('short', 'bob', 'long'))
       or (v_a ? 'hairColor' and coalesce(v_a ->> 'hairColor', '') not in ('black', 'brown', 'mikan', 'blonde', 'seto', 'pink'))
       or (v_a ? 'skinTone' and coalesce(v_a ->> 'skinTone', '') not in ('light', 'medium', 'tan', 'deep'))
       or (v_a ? 'eyeColor' and coalesce(v_a ->> 'eyeColor', '') not in ('brown', 'black', 'blue', 'green')) then
      perform private.fail('invalid_input', '選べない外見が指定されました。');
    end if;
    update public.characters
       set gender = coalesce(v_a ->> 'gender', gender),
           hair_style = coalesce(v_a ->> 'hairStyle', hair_style), hair_color = coalesce(v_a ->> 'hairColor', hair_color),
           skin_tone = coalesce(v_a ->> 'skinTone', skin_tone), eye_color = coalesce(v_a ->> 'eyeColor', eye_color)
     where user_id = v_uid;
  end if;
  update public.characters set updated_at = pg_catalog.now() where user_id = v_uid;
  return private.character_json(v_uid);
end;
$$;

-- ---- 権限 ----
revoke all on function public.complete_onboarding(text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.complete_onboarding(text, text, jsonb, text, text) to authenticated;
revoke all on function public.update_character(jsonb) from public, anon, authenticated;
grant execute on function public.update_character(jsonb) to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
