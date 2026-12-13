import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './AppLayout'
import PilihPage from './pages/PilihPage'
import DaerahPage from './pages/DaerahPage'
import KalkulatorPage from './pages/KalkulatorPage'
import JelajahiPage from './pages/JelajahiPage'
import TentangPage from './pages/TentangPage'
import { useDaerahku } from './data/daerah'

function Daerahku() {
  const kode = useDaerahku()
  return kode ? <DaerahPage kode={String(kode)} /> : <Navigate to="/pilih" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="pilih" element={<PilihPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<Daerahku />} />
        <Route path="kalkulator" element={<KalkulatorPage />} />
        <Route path="jelajahi" element={<JelajahiPage />} />
        <Route path="kabupaten/:kode" element={<DaerahPage />} />
        <Route path="tentang" element={<TentangPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
