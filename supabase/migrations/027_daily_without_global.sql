-- =============================================================================
-- EhimeWalk：027 デイリークエストから「グローバルクエストの報酬を 1 つ受け取る」（global_1）をなくす。
-- 026 のあとに実行する。何回実行してもよい。ユーザーのデータは消さない（受け取ったみかんポイントもそのまま）
--
-- - これからのデイリークエストは「アプリをひらく」＋ 歩数・チェックイン・ガチャから 1 つずつ（どれも 1 人でできる）
-- - 今日のミッションに global_1 が入っている人は、入っていない種類のいちばんやさしいミッション
--   （今日 2,000 歩・1 回チェックイン・ガチャ 1 回）に入れかえる。前の日の記録はそのまま
-- =============================================================================

update public.daily_mission_sets s
   set mission_ids = array_replace(s.mission_ids, 'global_1', (
         select d.mission_id from public.daily_missions d
          where d.category in ('steps', 'spot', 'gacha')
            and not exists (select 1 from public.daily_missions x
                             where x.mission_id = any (s.mission_ids) and x.category = d.category)
          order by d.sort_order
          limit 1))
 where s.mission_date = private.jst_today() and 'global_1' = any (s.mission_ids);

-- 入れかえる種類がなかったとき（ふつうはない）は、global_1 を外すだけ
update public.daily_mission_sets
   set mission_ids = array_remove(mission_ids, null)
 where mission_date = private.jst_today() and array_position(mission_ids, null) is not null;

delete from public.daily_missions where mission_id = 'global_1';
