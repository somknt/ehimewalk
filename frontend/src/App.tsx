import { Route, Routes } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { useGameSounds } from './features/sound/useGameSounds'
import { AdventurePage } from './pages/AdventurePage'
import { FriendsPage } from './pages/FriendsPage'
import { GachaPage } from './pages/GachaPage'
import { HomePage } from './pages/HomePage'
import { IphoneStepsPage } from './pages/IphoneStepsPage'
import { MyPage, MySettingsPage } from './pages/MyPage'
import { QuestsPage } from './pages/QuestsPage'
import { ZukanPage } from './pages/ZukanPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RankingPage } from './pages/RankingPage'
import { SpotDetailPage } from './pages/SpotDetailPage'
import { StepsPage } from './pages/StepsPage'
import { WardrobePage } from './pages/WardrobePage'
import { WelcomePage } from './pages/WelcomePage'
import { SessionProvider } from './session/SessionProvider'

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
          <Route path="steps/iphone" element={<IphoneStepsPage />} />
          <Route path="adventure" element={<AdventurePage />} />
          <Route path="adventure/spots/:spotId" element={<SpotDetailPage />} />
          <Route path="gacha" element={<GachaPage />} />
          <Route path="gacha/wardrobe" element={<WardrobePage />} />
          <Route path="friends" element={<FriendsPage />} />
          <Route path="ranking" element={<RankingPage />} />
          <Route path="quests" element={<QuestsPage />} />
          <Route path="mypage" element={<MyPage />} />
          <Route path="mypage/zukan" element={<ZukanPage />} />
          <Route path="mypage/settings" element={<MySettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </SessionProvider>
  )
}
