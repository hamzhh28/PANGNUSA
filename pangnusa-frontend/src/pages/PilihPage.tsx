import { useMemo, useRef, useState } from 'react'
import { LocateFixed, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import Halaman from '../components/Halaman'
import { useNcprData, type NCPRKabupaten } from '../data/ncpr'
import { formatKecukupan, ncprUtama, simpanDaerahku, STATUS_AWAM, statusAwam, useDaerahku, type StatusAwam } from '../data/daerah'

const PER_HALAMAN = 10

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
  const [halaman, setHalaman] = useState(0)
  const daftarRef = useRef<HTMLElement>(null)

  const q = cari.trim().toLowerCase()
  const daftar = useMemo(
    () => data.kabupaten.filter((k) => !q || k.nama.toLowerCase().includes(q) || k.provinsi.toLowerCase().includes(q)),
    [data.kabupaten, q],
  )
  const jumlahHalaman = Math.ceil(daftar.length / PER_HALAMAN)
  const tampil = daftar.slice(halaman * PER_HALAMAN, (halaman + 1) * PER_HALAMAN)

  function keHalaman(h: number) {
    setHalaman(h)
    daftarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0A6B5D] via-[#06594D] to-[#03463B] text-white">
        <img src="/logo-siluet.png" alt="" className="pointer-events-none absolute -right-12 top-10 w-56 opacity-10 brightness-0 invert" />
        <div className="relative mx-auto max-w-[560px] px-5 pt-6 pb-24">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-[17px] font-bold tracking-wide">
              <span className="grid size-9 place-items-center rounded-xl bg-white"><img src="/logo.png" alt="" className="size-7" /></span> PANGNUSA
            </p>
            {sudahPilih && <Link to="/daerahku" className="text-[13px] font-semibold text-white/90 hover:underline">Batal</Link>}
          </div>
          <p className="muncul mt-10 inline-block rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold tracking-wide">
            Ramalan {data.meta.edisi_ramalan}
          </p>
          <h1 className="muncul mt-3 text-[30px] font-bold leading-[1.15] tracking-tight" style={{ animationDelay: '80ms' }}>
            Cukupkah pangan<br />di daerahmu?
          </h1>
          <p className="muncul mt-3 max-w-[400px] text-[15px] leading-6 text-white/85" style={{ animationDelay: '160ms' }}>
            Cek apakah produksi pangan kabupatenmu cukup untuk penduduknya.
          </p>
        </div>
        <Sawah />
      </header>

      <main className="relative mx-auto -mt-16 max-w-[560px] px-5 pb-12">
        <section className="muncul rounded-2xl bg-white p-5 shadow-[0_12px_32px_-12px_rgba(11,85,96,0.35)]" style={{ animationDelay: '240ms' }}>
          <h2 className="text-[16px] font-bold text-[#142B3B]">Kamu tinggal di mana?</h2>
          <div className="relative mt-3">
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A8C9B]" />
            <input
              type="search"
              value={cari}
              onChange={(e) => { setCari(e.target.value); setHalaman(0) }}
              placeholder="Ketik nama kabupaten"
              aria-label="Cari kabupaten"
              className="w-full rounded-xl border border-[#D5DEE5] bg-[#F9FBFC] py-3 pr-4 pl-11 text-[15px] outline-none focus:border-[#087F8C] focus:bg-white"
            />
          </div>
          <button
            type="button"
            onClick={pakaiLokasi}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#06594D] px-4 py-3 text-[14px] font-semibold text-white hover:bg-[#03463B]"
          >
            <LocateFixed size={17} aria-hidden="true" /> Pakai lokasi HP
          </button>
          {pesanLokasi && <p role="status" className="mt-3 text-[13px] leading-5 text-[#64748B]">{pesanLokasi}</p>}
        </section>

        {loading && <p role="status" className="mt-8 text-center text-[13px] text-[#64748B]">Memuat daftar kabupaten…</p>}
        {error && <p role="alert" className="mt-8 text-[13px] text-[#A33A42]">Data gagal dimuat: {error}</p>}

        {!q && data.kabupaten.length > 0 && <Gambaran kabupaten={data.kabupaten} />}

        {q.startsWith('kota') && (
          <p className="mt-5 rounded-xl bg-[#EEF2F5] p-4 text-[13px] leading-5 text-[#526778]">
            PANGNUSA hanya menghitung kabupaten. Produksi pangan kota tidak dihitung dalam FSVA, jadi pilih kabupaten di sekitar kotamu.
          </p>
        )}

        {daftar.length > 0 && (
          <section ref={daftarRef} className="mt-6 scroll-mt-4">
            <h2 className="px-1 text-[13px] font-semibold text-[#526778]">
              {q ? `Hasil pencarian (${daftar.length})` : `Semua kabupaten (${daftar.length})`}
            </h2>
            <ul className="mt-2 divide-y divide-[#EEF2F5] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              {tampil.map((k) => {
                const n = ncprUtama(k)
                const warna = n == null ? 'bg-[#EEF2F5] text-[#64748B]' : n >= 1 ? 'bg-[#FCEEEE] text-[#B43B43]' : 'bg-[#EAF6F0] text-[#23865C]'
                return (
                  <li key={k.kode_bps}>
                    <button
                      type="button"
                      onClick={() => pilih(k.kode_bps)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F3F8F9]"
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
            <Halaman ke={halaman} jumlah={jumlahHalaman} pindah={keHalaman} />
          </section>
        )}
        {!loading && !error && !daftar.length && !q.startsWith('kota') && (
          <p className="mt-6 text-center text-[13px] text-[#64748B]">Kabupaten tidak ditemukan. Coba ejaan lain.</p>
        )}
      </main>
    </div>
  )
}

const WARNA_BATANG: Record<StatusAwam, string> = {
  cukup: '#23865C', membaik: '#2563A8', perlu_diperhatikan: '#D9962B', belum_cukup: '#C4545C',
}

/** Ringkasan seluruh kabupaten: satu batang bertumpuk, tiap status bisa diklik ke Jelajahi. */
function Gambaran({ kabupaten }: { kabupaten: NCPRKabupaten[] }) {
  const urutan: StatusAwam[] = ['cukup', 'membaik', 'perlu_diperhatikan', 'belum_cukup']
  const jumlah = Object.fromEntries(urutan.map((s) => [s, kabupaten.filter((k) => statusAwam(k) === s).length])) as Record<StatusAwam, number>
  return (
    <section className="muncul mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5" style={{ animationDelay: '320ms' }}>
      <h2 className="text-[13px] font-semibold text-[#526778]">Gambaran {kabupaten.length} kabupaten</h2>
      <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {urutan.map((s) => <div key={s} style={{ flexGrow: jumlah[s], backgroundColor: WARNA_BATANG[s] }} />)}
      </div>
      <ul className="mt-3 grid gap-0.5 sm:grid-cols-2 sm:gap-x-4">
        {urutan.map((s) => (
          <li key={s}>
            <Link to={`/jelajahi?status=${s}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F3F8F9]">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: WARNA_BATANG[s] }} aria-hidden="true" />
              <span className="whitespace-nowrap text-[13px] text-[#3F596B]">{STATUS_AWAM[s].label}</span>
              <span className="ml-auto text-[13px] font-bold tabular-nums text-[#142B3B]">{jumlah[s]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Hiasan terasering sawah di bawah header; lapisan terakhir sewarna latar halaman. */
function Sawah() {
  return (
    <svg viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 w-full">
      <path d="M0 48 C70 22 150 58 230 34 S350 18 400 30 V90 H0Z" fill="#fff" fillOpacity=".07" />
      <path d="M0 60 C90 38 190 72 290 48 S380 42 400 50 V90 H0Z" fill="#fff" fillOpacity=".09" />
      <path d="M0 60 C90 38 190 72 290 48 S380 42 400 50" fill="none" stroke="#fff" strokeOpacity=".18" />
      <path d="M0 71 C100 54 200 80 300 62 S385 60 400 64" fill="none" stroke="#fff" strokeOpacity=".14" />
      <path d="M0 80 C120 68 230 90 400 74 V90 H0Z" fill="#F6F8FA" />
    </svg>
  )
}
