-- =============================================================================
-- EhimeWalk：023 ガチャで持っているアイテムが出たとき、コインの変換に足して、みかんポイントも付ける（2026-12-10 決定）。
-- 022 のあとに実行する。何回実行してもよい。データは消さない
--
-- - もらえるみかんポイント：N 2・R 5・SR 15・SSR（ウルトラレア）50（gacha_rates.duplicate_mikan_points）。
--   コインの変換（N 5・R 15・SR 30・SSR 50）はいままでどおり
-- - 画面の値は frontend/src/data/items.ts の GACHA_DUPLICATE_MIKAN（同じにする）
-- - みかんポイントの記録は mikan_point_transactions（reason = 'gacha_duplicate'、ref_key = ガチャの draw_id。1 回の抽選で 1 回だけ）
-- - draw_gacha は 001 の内容に、みかんポイントを足した。返す値に mikanRefund を足す
-- =============================================================================

-- ---- テーブル ----

alter table public.gacha_rates add column if not exists duplicate_mikan_points integer not null default 0;
alter table public.gacha_rates drop constraint if exists gacha_rates_duplicate_mikan_points_check;
alter table public.gacha_rates add constraint gacha_rates_duplicate_mikan_points_check
  check (duplicate_mikan_points >= 0 and duplicate_mikan_points <= 100);
update public.gacha_rates set duplicate_mikan_points = case rarity
  when 'N' then 2 when 'R' then 5 when 'SR' then 15 when 'SSR' then 50 else duplicate_mikan_points end;

alter table public.gacha_draws add column if not exists mikan_refund integer not null default 0;

-- みかんポイントの理由に gacha_duplicate を足す（012 の内容に足した）
alter table public.mikan_point_transactions drop constraint if exists mikan_point_transactions_reason_check;
alter table public.mikan_point_transactions add constraint mikan_point_transactions_reason_check
  check (reason in ('step_reward', 'item_exchange', 'demo_grant', 'admin_adjustment', 'gacha_duplicate'));
-- 同じ抽選で 2 回付けない
create unique index if not exists mikan_point_transactions_gacha_once_idx
  on public.mikan_point_transactions (user_id, ref_key) where reason = 'gacha_duplicate';

-- ---- 関数 ----

create or replace function public.draw_gacha()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_uid();
  v_cost constant integer := 50;
  v_balance integer;
  v_r double precision;
  v_rarity public.rarity;
  v_refund_coins integer;
  v_refund_mikan integer;
  v_count integer;
  v_item_id text;
  v_draw_id uuid := pg_catalog.gen_random_uuid();
  v_dup boolean;
  v_refund integer := 0;
  v_mikan integer := 0;
begin
  perform private.lock_user(v_uid);
  select balance into v_balance from public.coin_balances where user_id = v_uid;
  if v_balance < v_cost then
    perform private.fail('insufficient_points', 'コインが足りません。あと ' || (v_cost - v_balance) || ' コインでガチャを引けます。');
  end if;
  -- レア度を決める（確率の累積和）
  v_r := private.secure_random();
  select rarity, duplicate_coins, duplicate_mikan_points into v_rarity, v_refund_coins, v_refund_mikan from (
    select rarity, duplicate_coins, duplicate_mikan_points, sum(probability) over (order by sort_order) as cumulative
      from public.gacha_rates
  ) x where v_r < cumulative order by cumulative limit 1;
  if v_rarity is null then
    -- 浮動小数の端数で外れたときは最後のレア度
    select rarity, duplicate_coins, duplicate_mikan_points into v_rarity, v_refund_coins, v_refund_mikan
      from public.gacha_rates order by sort_order desc limit 1;
  end if;
  -- そのレア度のガチャ対象から同じ確率で 1 つ
  select count(*) into v_count from public.items where acquisition = 'gacha' and rarity = v_rarity;
  if v_count = 0 then perform private.fail('server_error', 'ガチャの設定に誤りがあります。'); end if;
  select item_id into v_item_id from public.items where acquisition = 'gacha' and rarity = v_rarity
   order by item_id offset floor(private.secure_random() * v_count)::integer limit 1;
  v_dup := exists (select 1 from public.inventory where user_id = v_uid and item_id = v_item_id);
  perform private.add_coins(v_uid, -v_cost, 'gacha_draw', v_draw_id::text);
  if v_dup then
    -- 重複は所持せず、レア度に応じたコインに変換し、みかんポイントも付ける
    v_refund := v_refund_coins;
    if v_refund > 0 then perform private.add_coins(v_uid, v_refund, 'gacha_refund', v_draw_id::text); end if;
    v_mikan := coalesce(v_refund_mikan, 0);
    if v_mikan > 0 then perform private.add_mikan_points(v_uid, v_mikan, 'gacha_duplicate', v_draw_id::text); end if;
  else
    insert into public.inventory (user_id, item_id, acquired_via) values (v_uid, v_item_id, 'gacha');
  end if;
  insert into public.gacha_draws (draw_id, user_id, item_id, rarity, is_duplicate, cost, refund, mikan_refund)
  values (v_draw_id, v_uid, v_item_id, v_rarity, v_dup, v_cost, v_refund, v_mikan);
  select balance into v_balance from public.coin_balances where user_id = v_uid;
  return jsonb_build_object('drawId', v_draw_id, 'itemId', v_item_id, 'rarity', v_rarity, 'isDuplicate', v_dup,
                            'cost', v_cost, 'refund', v_refund, 'mikanRefund', v_mikan, 'balance', v_balance);
end;
$$;
