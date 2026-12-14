import { useMemo, useState } from 'react'
import { LocateFixed, Sprout } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useNcprData } from '../data/ncpr'
import { formatKecukupan, ncprUtama, simpanDaerahku, useDaerahku } from '../data/daerah'

type Cincin = number[][]
interface Wilayah {
  properties: { kode: number; kota: boolean }
  geometry: { type: 'Polygon'; coordinates: Cincin[] } | { type: 'MultiPolygon'; coordinates: Cincin[][] }
}

/** Ray casting: titik [bujur, lintang] di dalam poligon (cincin lubang ikut dihitung). */
function diDalam([x, y]: number[], cincin: Cincin[]) {
  let masuk = false
  for (const c of cincin) {
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const [xi, yi] = c[i]
      const [xj, yj] = c[j]
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) masuk = !masuk
    }
  }
  return masuk
}

async function wilayahDi(bujur: number, lintang: number) {
  const peta: { features: Wilayah[] } = await fetch('/peta_kabupaten.json').then((r) => r.json())
  const titik = [bujur, lintang]
  return peta.features.find(({ geometry: g }) =>
    (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some((p) => diDalam(titik, p)),
  )?.properties ?? null
}

export default function PilihPage() {
  const { data, loading, error } = useNcprData()
  const sudahPilih = useDaerahku() !== null
  const navigate = useNavigate()
  const [cari, setCari] = useState('')
  const [pesanLokasi, setPesanLokasi] = useState<string | null>(null)

  const q = cari.trim().toLowerCase()
  const daftar = useMemo(
    () => data.kabupaten.filter((k) => !q || k.nama.toLowerCase().includes(q) || k.provinsi.toLowerCase().includes(q)),
    [data.kabupaten, q],
  )

  function pilih(kode: number) {
    simpanDaerahku(kode)
    navigate('/daerahku')
  }

  function pakaiLokasi() {
    if (!navigator.geolocation) {
      setPesanLokasi('Browser ini tidak bisa membaca lokasi. Cari nama kabupatenmu di atas.')
      return
    }
    setPesanLokasi('Mencari lokasimu…')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const w = await wilayahDi(coords.longitude, coords.latitude).catch(() => null)
        if (w && !w.kota && data.kabupaten.some((k) => k.kode_bps === w.kode)) pilih(w.kode)
        else setPesanLokasi(w?.kota
          ? 'Kamu sedang berada di kota. PANGNUSA hanya menghitung kabupaten, jadi pilih kabupaten di sekitarmu.'
          : 'Lokasimu tidak cocok dengan kabupaten mana pun. Cari nama kabupatenmu di atas.')
      },
      () => setPesanLokasi('Lokasi tidak bisa dibaca atau izinnya ditolak. Cari nama kabupatenmu di atas.'),
      { timeout: 10000 },
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#1E293B]">
      <div className="mx-auto max-w-[560px] px-5 pt-8 pb-12">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[17px] font-bold tracking-wide text-[#087F8C]">
            <Sprout size={22} aria-hidden="true" /> PANGNUSA
          </p>
          {sudahPilih && <Link to="/daerahku" className="text-[13px] font-semibold text-[#087F8C] hover:underline">Batal</Link>}
        </div>

        <h1 className="mt-8 text-[26px] font-bold tracking-tight text-[#142B3B]">Kamu tinggal di mana?</h1>
        <p className="mt-2 text-[14px] leading-6 text-[#64748B]">
          Pilih kabupatenmu sekali. Nanti PANGNUSA langsung menampilkan kondisi pangan di daerahmu.
        </p>

        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Ketik nama kabupaten, misal Kendal"
          aria-label="Cari kabupaten"
          className="mt-6 w-full rounded-xl border border-[#D5DEE5] bg-white px-4 py-3 text-[15px] outline-none focus:border-[#087F8C]"
        />
        <button
          type="button"
          onClick={pakaiLokasi}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D5DEE5] bg-white px-4 py-3 text-[14px] font-semibold text-[#142B3B] hover:bg-[#F1F5F8]"
        >
          <LocateFixed size={17} aria-hidden="true" /> Pakai lokasi HP
        </button>
        {pesanLokasi && <p role="status" className="mt-3 text-[13px] leading-5 text-[#64748B]">{pesanLokasi}</p>}

        {loading && <p role="status" className="mt-8 text-center text-[13px] text-[#64748B]">Memuat daftar kabupaten…</p>}
        {error && <p role="alert" className="mt-8 text-[13px] text-[#A33A42]">Data gagal dimuat: {error}</p>}

        {q.startsWith('kota') && (
          <p className="mt-5 rounded-xl bg-[#EEF2F5] p-4 text-[13px] leading-5 text-[#526778]">
            PANGNUSA hanya menghitung kabupaten. Produksi pangan kota tidak dihitung dalam FSVA, jadi pilih kabupaten di sekitar kotamu.
          </p>
        )}

        <ul className="mt-5 divide-y divide-[#E8EDF1]">
          {daftar.map((k) => {
            const n = ncprUtama(k)
            const warna = n == null ? 'bg-[#EEF2F5] text-[#64748B]' : n >= 1 ? 'bg-[#FCEEEE] text-[#B43B43]' : 'bg-[#EAF6F0] text-[#23865C]'
            return (
              <li key={k.kode_bps}>
                <button
                  type="button"
                  onClick={() => pilih(k.kode_bps)}
                  className="flex w-full items-center justify-between gap-3 px-1 py-3 text-left hover:bg-[#EEF3F6]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-[#142B3B]">{k.nama}</span>
                    <span className="block truncate text-[12px] text-[#7A8C9B]">{k.provinsi}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${warna}`}>{formatKecukupan(n)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {!loading && !error && !daftar.length && !q.startsWith('kota') && (
          <p className="mt-6 text-center text-[13px] text-[#64748B]">Kabupaten tidak ditemukan. Coba ejaan lain.</p>
        )}
      </div>
    </div>
  )
}
