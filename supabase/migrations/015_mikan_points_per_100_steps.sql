-- =============================================================================
-- EhimeWalk：015 みかんポイントを「100 歩 = 1」にする（2026-12-08 決定。前は 10 歩 = 1）。014 のあとに実行する
-- 何回実行してもよい。データは消さない
--
-- - 歩数でもらえるみかんポイントは、その日の歩数 ÷ 100（端数は切り捨て。1 日の上限なし。直近 7 日分）
-- - 付与済みの数（step_records.awarded_mikan_points）は、はじめて実行したときだけ 100 歩 = 1 の数に直す（10 で割る）
--   例：3,192 歩で 319 付与済み → 31。この日は 3,200 歩になると 1 増える（二重には付かない）
-- - いま持っているみかんポイント（残高）は変えない
-- - 限定アイテムの交換に使うポイント（R 300・SR 600・SSR 1,000・N 200）は変えない
-- - 値を変えるときは frontend/src/domain/points.ts の STEPS_PER_POINT も直す
-- - 015 のあとに 012 を実行し直すと止まる（10 歩 = 1 に戻るため。012 の先頭で止める）
-- =============================================================================

-- はじめて実行したときだけ、付与済みの数を直す（2 回目からは private.steps_per_mikan_point があるので何もしない）
do $$
begin
  if not exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'private' and p.proname = 'steps_per_mikan_point') then
    update public.step_records set awarded_mikan_points = awarded_mikan_points / 10 where awarded_mikan_points > 0;
  end if;
end;
$$;

-- 何歩で 1 みかんポイントか
create or replace function private.steps_per_mikan_point()
returns integer language sql immutable set search_path = '' as $$
  select 100;
$$;

-- その日の歩数から、付与済みとの差分だけみかんポイントを付与する（012 の関数を置き換える。名前は同じ）
create or replace function private.award_step_coins(p_user_id uuid, p_date date)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  v_today date := private.jst_today();
  v_steps integer;
  v_awarded integer;
  v_add integer;
begin
  if p_date < v_today - 6 or p_date > v_today then
    return 0;
  end if;
  select steps, awarded_mikan_points into v_steps, v_awarded
    from public.step_records where user_id = p_user_id and step_date = p_date for update;
  if not found then
    return 0;
  end if;
  v_add := greatest(0, (v_steps / private.steps_per_mikan_point()) - v_awarded);
  if v_add > 0 then
    update public.step_records set awarded_mikan_points = awarded_mikan_points + v_add where user_id = p_user_id and step_date = p_date;
    perform private.add_mikan_points(p_user_id, v_add, 'step_reward', private.date_key(p_date));
  end if;
  return v_add;
end;
$$;

-- 限定アイテムの交換（012 の内容から、足りないときの「約 ○ 歩」だけを 100 歩 = 1 にした）
create or replace function public.exchange_spot_item(p_spot_id text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  s public.spots;
  v_rarity public.rarity;
  v_price integer;
  v_points integer;
begin
  select * into s from public.spots where spot_id = p_spot_id;
  if not found or s.tier = 'small' or s.reward_item_id is null then
    perform private.fail('not_found', 'このスポットには、交換できる限定アイテムがありません。');
  end if;
  select rarity into v_rarity from public.items where item_id = s.reward_item_id;
  v_price := private.exchange_price(v_rarity);

  perform private.lock_user(v_uid);
  if exists (select 1 from public.inventory where user_id = v_uid and item_id = s.reward_item_id) then
    return jsonb_build_object('itemId', s.reward_item_id, 'exchanged', false, 'alreadyOwned', true, 'cost', 0,
                              'balance', private.balance_json(v_uid));
  end if;
  if not exists (select 1 from public.visits where user_id = v_uid and spot_id = s.spot_id) then
    perform private.fail('invalid_input', '先にこのスポットを訪れてチェックインすると、交換できるようになります。');
  end if;
  select mikan_points into v_points from public.coin_balances where user_id = v_uid;
  if v_points < v_price then
    perform private.fail('insufficient_points',
      'みかんポイントが足りません。あと ' || (v_price - v_points) || ' ポイント（約 '
      || ((v_price - v_points) * private.steps_per_mikan_point()) || ' 歩）で交換できます。');
  end if;
  perform private.add_mikan_points(v_uid, -v_price, 'item_exchange', s.reward_item_id);
  insert into public.inventory (user_id, item_id, acquired_via) values (v_uid, s.reward_item_id, 'spot')
  on conflict (user_id, item_id) do nothing;
  return jsonb_build_object('itemId', s.reward_item_id, 'exchanged', true, 'alreadyOwned', false, 'cost', v_price,
                            'balance', private.balance_json(v_uid));
end;
$$;

-- ---- 権限 ----
revoke all on function public.exchange_spot_item(text) from public, anon, authenticated;
grant execute on function public.exchange_spot_item(text) to authenticated;
revoke all on function private.steps_per_mikan_point() from public, anon, authenticated;
revoke all on function private.award_step_coins(uuid, date) from public, anon, authenticated;
