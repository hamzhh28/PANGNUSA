import { useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import Halaman from '../components/Halaman'
import { useNcprData } from '../data/ncpr'
import { formatKecukupan, ncprUtama, statusAwam, STATUS_AWAM, type StatusAwam } from '../data/daerah'

const PER_HALAMAN = 10
const STATUS: StatusAwam[] = ['perlu_diperhatikan', 'membaik', 'belum_cukup', 'cukup']
const URUTAN = { kurang: 'Paling kurang dulu', cukup: 'Paling cukup dulu', az: 'A–Z' } as const
type Urutan = keyof typeof URUTAN

const pilihan = 'rounded-full border px-3.5 py-1.5 text-[13px] font-semibold'
const aktif = (ya: boolean) => (ya ? 'border-[#142B3B] bg-[#142B3B] text-white' : 'border-[#D5DEE5] bg-white text-[#3F596B] hover:bg-[#F1F5F8]')

export default function JelajahiPage() {
  const { data, loading, error } = useNcprData()
  const [params, setParams] = useSearchParams()
  const daftarRef = useRef<HTMLUListElement>(null)

  // Filter dan halaman disimpan di URL supaya tetap sama saat kembali dari halaman kabupaten.
  const cari = params.get('cari') ?? ''
  const provinsi = params.get('provinsi') ?? ''
  const status = STATUS.find((s) => s === params.get('status')) ?? null
  const u = params.get('urut')
  const urutan: Urutan = u === 'cukup' || u === 'az' ? u : 'kurang'

  function ubah(kunci: string, nilai: string | null) {
    setParams((p) => {
      const baru = new URLSearchParams(p)
      if (nilai) baru.set(kunci, nilai)
      else baru.delete(kunci)
      if (kunci !== 'hal') baru.delete('hal')   // filter berubah: kembali ke halaman 1
      return baru
    }, { replace: true })
  }

  function keHalaman(h: number) {
    ubah('hal', h ? String(h + 1) : null)
    daftarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const semua = useMemo(
    () => data.kabupaten.map((k) => ({ k, n: ncprUtama(k), s: statusAwam(k) })),
    [data.kabupaten],
  )
  const daftarProvinsi = useMemo(() => [...new Set(data.kabupaten.map((k) => k.provinsi))].sort((a, b) => a.localeCompare(b, 'id')), [data.kabupaten])

  const q = cari.trim().toLowerCase()
  const sesuaiCari = semua.filter(({ k }) => (!q || k.nama.toLowerCase().includes(q)) && (!provinsi || k.provinsi === provinsi))
  const hasil = sesuaiCari
    .filter(({ s }) => !status || s === status)
    .sort((a, b) => {
      if (urutan === 'az') return a.k.nama.localeCompare(b.k.nama, 'id')
      if (a.n == null || b.n == null) return (a.n == null ? 1 : 0) - (b.n == null ? 1 : 0)
      return urutan === 'kurang' ? b.n - a.n : a.n - b.n
    })
  const jumlahHalaman = Math.ceil(hasil.length / PER_HALAMAN)
  const hal = Math.min(Math.max(0, (Number(params.get('hal')) || 1) - 1), Math.max(0, jumlahHalaman - 1))

  if (loading) return <p role="status" className="py-12 text-center text-[13px] text-[#64748B]">Memuat daftar kabupaten…</p>
  if (error) return <p role="alert" className="text-[13px] text-[#A33A42]">Data gagal dimuat: {error}</p>

  return (
    <>
      <h1 className="text-[26px] font-bold tracking-tight text-[#142B3B]">Jelajahi daerah lain</h1>
      <p className="mt-1 text-[14px] text-[#64748B]">Bandingkan kecukupan produksi pangan 416 kabupaten di Indonesia.</p>

      <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <input
          type="search"
          value={cari}
          onChange={(e) => ubah('cari', e.target.value)}
          placeholder="Cari nama kabupaten"
          aria-label="Cari nama kabupaten"
          className="rounded-xl border border-[#D5DEE5] bg-white px-4 py-2.5 text-[14px] outline-none focus:border-[#087F8C]"
        />
        <select value={provinsi} onChange={(e) => ubah('provinsi', e.target.value)} aria-label="Provinsi" className="rounded-xl border border-[#D5DEE5] bg-white px-3 py-2.5 text-[14px]">
          <option value="">Semua provinsi</option>
          {daftarProvinsi.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={urutan} onChange={(e) => ubah('urut', e.target.value)} aria-label="Urutkan" className="rounded-xl border border-[#D5DEE5] bg-white px-3 py-2.5 text-[14px]">
          {Object.entries(URUTAN).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Saring menurut status">
        <button type="button" onClick={() => ubah('status', null)} aria-pressed={!status} className={`${pilihan} ${aktif(!status)}`}>
          Semua ({sesuaiCari.length})
        </button>
        {STATUS.map((s) => (
          <button key={s} type="button" onClick={() => ubah('status', s)} aria-pressed={status === s} className={`${pilihan} ${aktif(status === s)}`}>
            {STATUS_AWAM[s].label} ({sesuaiCari.filter((x) => x.s === s).length})
          </button>
        ))}
      </div>

      <ul ref={daftarRef} className="mt-5 scroll-mt-20 divide-y divide-[#E8EDF1] rounded-2xl border border-[#E2E8F0] bg-white">
        {hasil.slice(hal * PER_HALAMAN, (hal + 1) * PER_HALAMAN).map(({ k, n, s }) => (
          <li key={k.kode_bps}>
            <Link to={`/kabupaten/${k.kode_bps}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F6F9FA]">
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-[#142B3B]">{k.nama}</span>
                <span className="block truncate text-[12px] text-[#7A8C9B]">{k.provinsi}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {s && <span className={`hidden rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:inline ${STATUS_AWAM[s].warna}`}>{STATUS_AWAM[s].label}</span>}
                <span className={`w-16 text-right text-[15px] font-bold tabular-nums ${n == null ? 'text-[#64748B]' : n >= 1 ? 'text-[#B43B43]' : 'text-[#23865C]'}`}>{formatKecukupan(n)}</span>
              </span>
            </Link>
          </li>
        ))}
        {!hasil.length && <li className="px-4 py-8 text-center text-[13px] text-[#64748B]">Tidak ada kabupaten yang cocok.</li>}
      </ul>

      <Halaman ke={hal} jumlah={jumlahHalaman} pindah={keHalaman} />
      <p className="mt-6 text-[12px] leading-5 text-[#7A8C9B]">
        Persen = produksi pangan dibanding kebutuhan penduduk, menurut ramalan FSVA 2027. Untuk {semua.filter(({ k }) => !k.diramal).length} kabupaten yang tidak diramal, angkanya dari data resmi FSVA 2026.
      </p>
    </>
  )
}
