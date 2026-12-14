import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './AppLayout'
import PilihPage from './pages/PilihPage'
import DaerahPage from './pages/DaerahPage'
import KalkulatorPage from './pages/KalkulatorPage'
import JelajahiPage from './pages/JelajahiPage'
import TentangPage from './pages/TentangPage'
import { useDaerahku } from './data/daerah'

/** Alamat utama tetap "/" (untuk poster): pengunjung baru langsung memilih daerah, yang sudah memilih ke Daerahku. */
function Beranda() {
  return useDaerahku() ? <Navigate to="/daerahku" replace /> : <PilihPage />
}

function Daerahku() {
  const kode = useDaerahku()
  return kode ? <DaerahPage kode={String(kode)} /> : <Navigate to="/" replace />
}

export default function App() {
  return (
    <Routes>
      <Route index element={<Beranda />} />
      <Route path="pilih" element={<PilihPage />} />
      <Route element={<AppLayout />}>
        <Route path="daerahku" element={<Daerahku />} />
        <Route path="kalkulator" element={<KalkulatorPage />} />
        <Route path="jelajahi" element={<JelajahiPage />} />
        <Route path="kabupaten/:kode" element={<DaerahPage />} />
        <Route path="tentang" element={<TentangPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
