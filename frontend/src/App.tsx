import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { AdminPage } from './pages/AdminPage'
import { useGameSounds } from './features/sound/useGameSounds'
import { AdventurePage } from './pages/AdventurePage'
import { GachaPage } from './pages/GachaPage'
import { GlobalPage } from './pages/GlobalPage'
import { HomePage } from './pages/HomePage'
import { IphoneStepsRedirect, StepsConnectPage } from './pages/StepsConnectPage'
import { MyPage, MySettingsPage } from './pages/MyPage'
import { QuestsPage } from './pages/QuestsPage'
import { ZukanPage } from './pages/ZukanPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SpotDetailPage } from './pages/SpotDetailPage'
import { StepsPage } from './pages/StepsPage'
import { WardrobePage } from './pages/WardrobePage'
import { GachaLineupPage } from './pages/GachaLineupPage'
import { WelcomePage } from './pages/WelcomePage'
import { SessionProvider } from './session/SessionProvider'

/** 前の場所から新しい場所へ（?tab= などはそのまま） */
function RedirectKeepingQuery({ to }: { to: string }) {
  const { search } = useLocation()
  return <Navigate to={`${to}${search}`} replace />
}

export default function App() {
  // 効果音と BGM
  useGameSounds()
  return (
    <SessionProvider>
      <Routes>
        {/* 初回のキャラクター作成（共通レイアウトの外に置く） */}
        <Route path="welcome" element={<WelcomePage />} />
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="steps" element={<StepsPage />} />
          <Route path="steps/connect" element={<StepsConnectPage />} />
          {/* iPhone のショートカットは取り込みのあと /steps/iphone に戻る（前の場所）。歩数計連携の iPhone の説明へ */}
          <Route path="steps/iphone" element={<IphoneStepsRedirect />} />
          <Route path="adventure" element={<AdventurePage />} />
          <Route path="adventure/spots/:spotId" element={<SpotDetailPage />} />
          <Route path="gacha" element={<GachaPage />} />
          <Route path="gacha/wardrobe" element={<WardrobePage />} />
          <Route path="gacha/lineup" element={<GachaLineupPage />} />
          <Route path="adventure/quests" element={<QuestsPage />} />
          <Route path="global" element={<GlobalPage />} />
          {/* 前の場所（ブックマークなど）は新しい場所へ */}
          <Route path="quests" element={<RedirectKeepingQuery to="/adventure/quests" />} />
          <Route path="friends" element={<Navigate to="/global" replace />} />
          <Route path="ranking" element={<Navigate to="/global?tab=ranking" replace />} />
          <Route path="mypage" element={<MyPage />} />
          <Route path="mypage/zukan" element={<ZukanPage />} />
          <Route path="mypage/settings" element={<MySettingsPage />} />
          {/* 管理者ツール（管理者でなければ「管理者だけのページです」） */}
          <Route path="admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </SessionProvider>
  )
}
