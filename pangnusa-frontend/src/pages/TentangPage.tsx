import { ChevronDown } from 'lucide-react'
import { Kartu } from '../components/Kartu'
import { useNcprData } from '../data/ncpr'
import { angka, STATUS_AWAM } from '../data/daerah'

const ARTI_STATUS = {
  cukup: 'Produksi di atas kebutuhan',
  belum_cukup: 'Produksi di bawah kebutuhan',
  perlu_diperhatikan: 'Tadinya cukup, diramal kurang',
  membaik: 'Tadinya kurang, diramal cukup',
} as const


export default function TentangPage() {
  const { data, loading, error } = useNcprData()
  // Ramalan FSVA 2027 memakai panen Januari–April, jadi kinerja yang ditampilkan adalah kinerja kondisi yang sama.
  const kinerja = data.meta.kinerja_jan_apr ?? data.meta.kinerja
  const diramal = data.kabupaten.filter((k) => k.diramal).length
  const tidakDiramal = data.kabupaten.length - diramal

  if (loading) return <p role="status" className="py-12 text-center text-[13px] text-[#64748B]">Memuat…</p>
  if (error) return <p role="alert" className="text-[13px] text-[#A33A42]">Data gagal dimuat: {error}</p>

  return (
    <div className="mx-auto max-w-[720px]">
      <h1 className="text-[26px] font-bold tracking-tight text-[#142B3B]">Tentang PANGNUSA</h1>
      <p className="mt-2 text-[15px] leading-6 text-[#3F596B]">
        PANGNUSA meramal apakah produksi pangan tiap kabupaten cukup untuk penduduknya, sebelum laporan resmi {data.meta.edisi_ramalan} terbit.
      </p>

      <Kartu className="mt-6 p-5">
        <h2 className="text-[15px] font-bold text-[#142B3B]">Cara membaca</h2>
        <p className="mt-2 text-[14px] leading-6 text-[#3F596B]">
          <strong>100%</strong> artinya produksi pangan pas dengan kebutuhan penduduk. Di bawah 100%, sebagian pangan didatangkan dari daerah lain.
        </p>
        <ul className="mt-4 space-y-2">
          {(Object.keys(ARTI_STATUS) as (keyof typeof ARTI_STATUS)[]).map((s) => (
            <li key={s} className="flex items-center gap-3 text-[13px] text-[#3F596B]">
              <span className={`w-[140px] shrink-0 rounded-full px-3 py-1 text-center text-[12px] font-semibold ${STATUS_AWAM[s].warna}`}>{STATUS_AWAM[s].label}</span>
              {ARTI_STATUS[s]}
            </li>
          ))}
        </ul>
      </Kartu>

      {kinerja && (
        <Kartu className="mt-4 p-5">
          <h2 className="text-[15px] font-bold text-[#142B3B]">Seberapa tepat?</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#EAF6F0] p-4">
              <p className="text-[28px] font-bold tabular-nums text-[#23865C]">{Math.round(kinerja.akurasi_status_persen)}<span className="text-[15px]"> dari 100</span></p>
              <p className="mt-1 text-[12px] leading-5 text-[#3F596B]">kabupaten statusnya ditebak benar oleh PANGNUSA</p>
            </div>
            <div className="rounded-xl bg-[#EEF2F5] p-4">
              <p className="text-[28px] font-bold tabular-nums text-[#526778]">{Math.round(kinerja.akurasi_status_jika_tidak_berubah_persen)}<span className="text-[15px]"> dari 100</span></p>
              <p className="mt-1 text-[12px] leading-5 text-[#3F596B]">kalau hanya ditebak "tidak berubah"</p>
            </div>
          </div>
          <p className="mt-4 text-[14px] leading-6 text-[#3F596B]">
            Dari {kinerja.perubahan_status_sebenarnya} kabupaten yang statusnya benar-benar berubah, {kinerja.perubahan_status_tertangkap} berhasil ditebak.
          </p>
          <p className="mt-2 text-[12px] text-[#8495A3]">Diuji pada {kinerja.diuji_pada}, dengan data panen Januari–April seperti ramalan sekarang.</p>
        </Kartu>
      )}

      <Kartu className="mt-4 p-5">
        <h2 className="text-[15px] font-bold text-[#142B3B]">Cara kerja</h2>
        <ol className="mt-3 space-y-2 text-[14px] leading-6 text-[#3F596B]">
          <li>1. Mengumpulkan data panen padi Januari–April 2026, harga beras, cuaca, dan data FSVA.</li>
          <li>2. Model kecerdasan buatan belajar dari perubahan tahun-tahun sebelumnya.</li>
          <li>3. Hasilnya: ramalan {data.meta.edisi_ramalan} untuk {diramal} kabupaten.</li>
        </ol>
      </Kartu>

      <Kartu className="mt-4 p-5">
        <h2 className="text-[15px] font-bold text-[#142B3B]">Yang perlu diingat</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-6 text-[#3F596B]">
          <li>Hanya menghitung produksi lokal. Pangan juga masuk lewat perdagangan antardaerah.</li>
          <li>Ini ramalan, bukan angka resmi. Angka resmi tetap FSVA dari Badan Pangan Nasional.</li>
          <li>Data panen 2026 baru sampai April, jadi ramalan bisa meleset.</li>
          <li>Kota tidak dihitung. {tidakDiramal} kabupaten tidak diramal karena datanya tidak lengkap.</li>
        </ul>
      </Kartu>

      <details className="group mt-4">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 text-[15px] font-bold text-[#142B3B] hover:bg-[#F6F9FA]">
          Detail teknis
          <ChevronDown size={18} className="text-[#7A8C9B] transition group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-3 space-y-3 px-1 text-[13px] leading-6 text-[#3F596B]">
          <p>
            Persen kecukupan = 100 ÷ NCPR (<i>Normative Consumption to Production Ratio</i>). NCPR adalah kebutuhan konsumsi normatif
            (300 gram beras per orang per hari) dibagi ketersediaan pangan dari produksi sendiri. NCPR 1 atau lebih berarti defisit.
          </p>
          <p>
            Model: {data.meta.model ?? 'FT-Transformer'}. Diuji pada {kinerja?.diuji_pada}: MASE {kinerja && angka(kinerja.mase, 3)},
            MAE {kinerja && angka(kinerja.mae, 3)}. MASE di bawah 1 berarti kesalahannya lebih kecil daripada baseline persistensi
            (menebak NCPR sama dengan edisi sebelumnya).
          </p>
          <p>
            Sumber data: FSVA Badan Pangan Nasional; produksi pangan dari BPS, Basis Data Statistik Pertanian Kementan, dan Open Data Aceh;
            harga beras PIHPS Bank Indonesia; cuaca NASA POWER; indeks El Niño (ONI) NOAA.
          </p>
        </div>
      </details>
    </div>
  )
}
