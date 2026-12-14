import type { ReactNode } from 'react'
import { Calculator, ChevronDown, Share2, ShieldAlert } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Kartu } from '../components/Kartu'
import { useNcprData, type NCPRKabupaten } from '../data/ncpr'
import {
  angka, formatKecukupan, ncprUtama, simpanDaerahku, statusAwam, STATUS_AWAM, useDaerahku, useDataDaerah, type DataDaerah,
} from '../data/daerah'

const persenUbah = (baru: number, lama: number) => {
  const p = Math.round((baru / lama - 1) * 100)
  return p === 0 ? 'sama' : `${p > 0 ? 'naik' : 'turun'} ${Math.abs(p)}%`
}

function Judul({ children }: { children: ReactNode }) {
  return <h2 className="text-[15px] font-bold text-[#142B3B]">{children}</h2>
}

function Sumber({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-[11px] text-[#8495A3]">{children}</p>
}

function Baris({ label, nilai, catatan, tingkat }: { label: string; nilai: string; catatan?: string; tingkat?: Tingkat }) {
  return (
    <li className="flex items-baseline justify-between gap-3 py-2.5">
      <span className="text-[13px] text-[#3F596B]">{label}</span>
      <span className="shrink-0 text-right">
        <span className={`text-[15px] font-bold tabular-nums ${tingkat ? TINGKAT[tingkat].warna : 'text-[#142B3B]'}`}>{nilai}</span>
        {tingkat && <span className="sr-only"> ({TINGKAT[tingkat].label})</span>}
        {catatan && <span className="block text-[11px] text-[#8495A3]">{catatan}</span>}
      </span>
    </li>
  )
}

/** Batang kecukupan, skala 0–200%; garis hitam = 100% kebutuhan. */
function Batang({ label, ncpr, ramalan = false }: { label: string; ncpr: number; ramalan?: boolean }) {
  const warna = ncpr >= 1 ? '#D16B73' : '#23865C'
  return (
    <li className={ramalan ? 'border-t border-dashed border-[#D5DEE5] pt-4' : undefined}>
      <div className="flex items-center justify-between text-[13px]">
        <span className="text-[#3F596B]">
          {label}
          {ramalan && <span className="ml-2 rounded-full bg-[#EEF2F5] px-2 py-0.5 text-[11px] font-semibold text-[#526778]">Ramalan</span>}
        </span>
        <span className="font-bold tabular-nums text-[#142B3B]">{formatKecukupan(ncpr)}</span>
      </div>
      <div className="relative mt-1.5 h-2.5 rounded-full bg-[#EEF2F5]" aria-hidden="true">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.min(200, 100 / ncpr) / 2}%`,
            // Batang ramalan bergaris supaya beda dari data resmi.
            background: ramalan ? `repeating-linear-gradient(135deg, ${warna} 0 5px, ${warna}55 5px 9px)` : warna,
          }}
        />
        <div className="absolute -top-1 -bottom-1 left-1/2 w-0.5 bg-[#142B3B]" />
      </div>
    </li>
  )
}

function DariTahunKeTahun({ k }: { k: NCPRKabupaten }) {
  const baris: [string, number | null | undefined][] = [
    ['FSVA 2024', k.ncpr_resmi?.['FSVA 2024']],
    ['FSVA 2025', k.ncpr_resmi?.['FSVA 2025']],
    ['FSVA 2026', k.ncpr_resmi?.['FSVA 2026']],
    ['FSVA 2027', k.diramal ? k.ncpr_ramalan : null],
  ]
  return (
    <Kartu className="p-5">
      <Judul>Dari tahun ke tahun</Judul>
      <ul className="mt-4 space-y-4">
        {baris.map(([label, n]) => typeof n === 'number' && n > 0 && <Batang key={label} label={label} ncpr={n} ramalan={label === 'FSVA 2027'} />)}
      </ul>
      <p className="mt-4 text-[12px] text-[#7A8C9B]">Garis hitam = 100%, pas dengan kebutuhan. Batang bergaris = ramalan.</p>
    </Kartu>
  )
}

function Tetangga({ kode, semua }: { kode: number[]; semua: NCPRKabupaten[] }) {
  const daftar = kode.map((t) => semua.find((x) => x.kode_bps === t)).filter((x): x is NCPRKabupaten => !!x && ncprUtama(x) != null)
  if (!daftar.length) return null
  return (
    <section className="mt-8">
      <Judul>Tetangga terdekat</Judul>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {daftar.map((x) => {
          const n = ncprUtama(x)!
          return (
            <Link key={x.kode_bps} to={`/kabupaten/${x.kode_bps}`} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 hover:border-[#087F8C]">
              <p className="truncate text-[13px] text-[#3F596B]">{x.nama}</p>
              <p className="mt-1 text-[22px] font-bold tabular-nums text-[#142B3B]">{formatKecukupan(n)}</p>
              <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${n >= 1 ? STATUS_AWAM.belum_cukup.warna : STATUS_AWAM.cukup.warna}`}>
                {n >= 1 ? 'Belum cukup' : 'Cukup'}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function Panen({ d }: { d: DataDaerah }) {
  const tahun = Object.entries(d.padi)
  const maks = Math.max(...tahun.map(([, v]) => v))
  const [a, b] = [d.padi_janapr['2025'], d.padi_janapr['2026']]
  const lain = ([['ubi_kayu', 'Ubi kayu'], ['ubi_jalar', 'Ubi jalar'], ['sagu', 'Sagu']] as const)
    .flatMap(([key, label]) => { const v = d.pangan_lain[key]; return v ? [`${label} ${angka(v[1])} ton (${v[0]})`] : [] })
  return (
    <Kartu className="p-5">
      <Judul>Panen padi (ton)</Judul>
      {a > 0 && b > 0 && (
        <p className="mt-3 rounded-xl bg-[#F1F7F8] p-3 text-[13px] text-[#142B3B]">
          Januari–April 2026: <strong>{angka(b)}</strong>, {persenUbah(b, a)} dari 2025
        </p>
      )}
      {tahun.length > 0 && (
        <ul className="mt-4 space-y-2">
          {tahun.map(([t, v]) => (
            <li key={t} className="grid grid-cols-[40px_minmax(0,1fr)_70px] items-center gap-2 text-[12px]">
              <span className="text-[#7A8C9B]">{t}</span>
              <span className="h-2 rounded-full bg-[#087F8C]/70" style={{ width: `${v / maks * 100}%` }} aria-hidden="true" />
              <span className="text-right tabular-nums text-[#142B3B]">{angka(v)}</span>
            </li>
          ))}
        </ul>
      )}
      {lain.length > 0 && <p className="mt-4 text-[12px] text-[#3F596B]">Pangan lain: {lain.join(' · ')}</p>}
      <Sumber>Sumber: Kementan dan BPS</Sumber>
    </Kartu>
  )
}

// ponytail: batas harga (naik 2%, 5%), hujan (±10%, ±25%), dan suhu (±0,3 °C, ±1 °C) dipilih sederhana untuk awam, bukan ambang resmi.
function HargaCuaca({ d, oni }: { d: DataDaerah; oni: number }) {
  const naik = d.harga['2026'] / d.harga['2025'] - 1
  const r = d.hujan / d.hujan_rata
  const hujan: [string, Tingkat] = r > 1.25 ? ['jauh lebih basah dari biasa', 'kurang'] : r > 1.1 ? ['lebih basah dari biasa', 'sedang']
    : r < 0.75 ? ['jauh lebih kering dari biasa', 'kurang'] : r < 0.9 ? ['lebih kering dari biasa', 'sedang'] : ['seperti biasa', 'baik']
  const t = d.suhu - d.suhu_rata
  const arah = t > 0 ? 'panas' : 'dingin'
  const suhu: [string, Tingkat] = Math.abs(t) > 1 ? [`lebih ${arah} dari biasa`, 'kurang']
    : Math.abs(t) > 0.3 ? [`sedikit lebih ${arah} dari biasa`, 'sedang'] : ['seperti biasa', 'baik']
  const iklim: [string, Tingkat] = oni >= 0.5 ? ['El Niño', 'kurang'] : oni <= -0.5 ? ['La Niña', 'sedang'] : ['Normal', 'baik']
  return (
    <Kartu className="p-5">
      <Judul>Harga beras dan cuaca</Judul>
      <ul className="mt-2 divide-y divide-[#EEF2F5]">
        <Baris
          label="Harga beras (provinsi)"
          nilai={`Rp${angka(d.harga['2026'])}/kg`}
          catatan={`${persenUbah(d.harga['2026'], d.harga['2025'])} dari tahun lalu`}
          tingkat={naik > 0.05 ? 'kurang' : naik > 0.02 ? 'sedang' : 'baik'}
        />
        <Baris label="Curah hujan setahun" nilai={`${angka(d.hujan)} mm`} catatan={hujan[0]} tingkat={hujan[1]} />
        <Baris label="Suhu rata-rata" nilai={`${angka(d.suhu, 1)} °C`} catatan={suhu[0]} tingkat={suhu[1]} />
        <Baris label="Iklim global" nilai={iklim[0]} catatan={iklim[1] === 'kurang' ? 'cenderung kering' : iklim[1] === 'sedang' ? 'cenderung basah' : undefined} tingkat={iklim[1]} />
      </ul>
      <Sumber>Agustus 2025–Juli 2026. Sumber: Bank Indonesia, NASA, NOAA</Sumber>
    </Kartu>
  )
}

// naikBaik: angka lebih tinggi berarti lebih baik (sekolah, harapan hidup); sisanya makin rendah makin baik.
const INDIKATOR = [
  { key: 'miskin', label: 'Penduduk miskin', satuan: '%', naikBaik: false },
  { key: 'stunting', label: 'Balita stunting', satuan: '%', naikBaik: false },
  { key: 'tanpa_air', label: 'Tanpa air minum layak', satuan: '%', naikBaik: false },
  { key: 'sekolah_perempuan', label: 'Lama sekolah perempuan', satuan: ' tahun', naikBaik: true },
  { key: 'pengeluaran_pangan', label: 'Belanja makan >65% pengeluaran', satuan: '%', naikBaik: false },
  { key: 'tanpa_listrik', label: 'Tanpa listrik', satuan: '%', naikBaik: false },
  { key: 'ahh', label: 'Harapan hidup', satuan: ' tahun', naikBaik: true },
]

type Tingkat = 'baik' | 'sedang' | 'kurang'
const TINGKAT: Record<Tingkat, { label: string; warna: string }> = {
  baik: { label: 'lebih baik', warna: 'text-[#23865C]' },
  sedang: { label: 'sedang', warna: 'text-[#A16B18]' },
  kurang: { label: 'kurang baik', warna: 'text-[#B43B43]' },
}

/** Dibanding 416 kabupaten: 25% terbaik = baik, 25% terburuk = kurang, sisanya sedang. */
function tingkat(v: number, [q25, q75]: [number, number], naikBaik: boolean): Tingkat {
  const [batasBaik, batasKurang] = naikBaik ? [q75, q25] : [q25, q75]
  if (naikBaik ? v >= batasBaik : v <= batasBaik) return 'baik'
  if (naikBaik ? v <= batasKurang : v >= batasKurang) return 'kurang'
  return 'sedang'
}

function Penduduk({ d, median, kuartil }: { d: DataDaerah; median: Record<string, number>; kuartil: Record<string, [number, number]> }) {
  return (
    <Kartu className="p-5 md:col-span-2">
      <Judul>Kondisi penduduk</Judul>
      <ul className="mt-2 divide-y divide-[#EEF2F5] md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0">
        {INDIKATOR.map(({ key, label, satuan, naikBaik }) => {
          const v = d.indikator[key]
          return v && (
            <Baris
              key={key}
              label={v[0] < 2026 ? `${label} (${v[0]})` : label}
              nilai={`${angka(v[1], 1)}${satuan}`}
              catatan={`umumnya ${angka(median[key], 1)}${satuan}`}
              tingkat={tingkat(v[1], kuartil[key], naikBaik)}
            />
          )
        })}
      </ul>
      <Sumber>Warna dibanding kabupaten lain. Sumber: FSVA 2026. "Umumnya" = nilai tengah 416 kabupaten</Sumber>
    </Kartu>
  )
}

export default function DaerahPage({ kode: kodeDaerahku }: { kode?: string }) {
  const params = useParams<{ kode: string }>()
  const kode = kodeDaerahku ?? params.kode
  const daerahku = useDaerahku()
  const { data, loading, error } = useNcprData()
  const mentah = useDataDaerah()
  const k = data.kabupaten.find((x) => String(x.kode_bps) === kode)

  if (loading) return <p role="status" className="py-12 text-center text-[13px] text-[#64748B]">Memuat data daerah…</p>
  if (error) return <p role="alert" className="text-[13px] text-[#A33A42]">Data gagal dimuat: {error}</p>
  if (!k) return <p className="py-12 text-center text-[14px] text-[#64748B]">Kabupaten tidak ditemukan. <Link to="/jelajahi" className="font-semibold text-[#087F8C]">Cari di Jelajahi</Link></p>

  const n = ncprUtama(k)
  const status = statusAwam(k)
  const adaRamalan = k.diramal && typeof k.ncpr_ramalan === 'number'
  const sumber = adaRamalan ? 'Ramalan FSVA 2027' : 'FSVA 2026 (tidak diramal)'
  const d = mentah?.kabupaten[String(k.kode_bps)]

  async function bagikan() {
    const url = `${location.origin}/kabupaten/${k!.kode_bps}`
    const teks = `${sumber}: produksi pangan ${k!.nama} cukup untuk ${formatKecukupan(n)} kebutuhan penduduknya. Cek daerahmu di PANGNUSA.`
    if (navigator.share) await navigator.share({ title: 'PANGNUSA', text: teks, url }).catch(() => {})
    else window.open(`https://wa.me/?text=${encodeURIComponent(`${teks} ${url}`)}`, '_blank', 'noopener')
  }

  return (
    <>
      <p className="text-[13px] text-[#64748B]">{daerahku === k.kode_bps ? 'Daerahku' : 'Kabupaten'}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold tracking-tight text-[#142B3B]">{k.nama}, {k.provinsi}</h1>
        {daerahku !== k.kode_bps && (
          <button type="button" onClick={() => simpanDaerahku(k.kode_bps)} className="rounded-lg border border-[#087F8C] px-3 py-1.5 text-[13px] font-semibold text-[#087F8C] hover:bg-[#EAF6F5]">
            Jadikan daerahku
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Kartu className="p-5">
          {status && <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${STATUS_AWAM[status].warna}`}>{STATUS_AWAM[status].label}</span>}
          <p className="mt-4 text-[48px] leading-none font-bold tabular-nums text-[#142B3B]">{formatKecukupan(n)}</p>
          <p className="mt-2 text-[14px] text-[#526778]">kebutuhan pangan penduduk tercukupi dari produksi sendiri</p>
          <p className="mt-1 text-[12px] text-[#8495A3]">{sumber}</p>
          {status && <p className="mt-4 text-[14px] leading-6 text-[#142B3B]">{STATUS_AWAM[status].kalimat}</p>}
          {k.cek_data_produksi && (
            <p className="mt-3 flex gap-2 rounded-xl bg-[#FFF8E8] p-3 text-[12px] leading-5 text-[#925C17]">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              Data panen daerah ini berubah sangat besar. Baca ramalannya dengan hati-hati.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={bagikan} className="flex items-center gap-2 rounded-lg bg-[#142B3B] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#21405A]">
              <Share2 size={16} aria-hidden="true" /> Bagikan
            </button>
            <Link to="/kalkulator" className="flex items-center gap-2 rounded-lg border border-[#D5DEE5] px-4 py-2.5 text-[14px] font-semibold text-[#142B3B] hover:bg-[#F1F5F8]">
              <Calculator size={16} aria-hidden="true" /> Hitung kebutuhan keluarga
            </Link>
          </div>
        </Kartu>
        <DariTahunKeTahun k={k} />
      </div>

      {d && <Tetangga kode={d.tetangga} semua={data.kabupaten} />}

      <p className="mt-6 text-[12px] leading-5 text-[#7A8C9B]">
        Angka ini hanya menghitung produksi lokal. Pangan juga masuk dari daerah lain lewat perdagangan.
      </p>

      {d && mentah && (
        <details className="group mt-8">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 text-[15px] font-bold text-[#142B3B] hover:bg-[#F6F9FA]">
            Dari mana ramalan ini?
            <ChevronDown size={18} className="text-[#7A8C9B] transition group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-3 text-[13px] text-[#64748B]">Data yang dipakai untuk meramal.</p>
          <p className="mt-1 flex flex-wrap gap-x-4 text-[12px] font-semibold" aria-hidden="true">
            {Object.values(TINGKAT).map((t) => <span key={t.label} className={t.warna}>● {t.label[0].toUpperCase() + t.label.slice(1)}</span>)}
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <Panen d={d} />
            <HargaCuaca d={d} oni={mentah.meta.oni} />
            <Penduduk d={d} median={mentah.meta.median} kuartil={mentah.meta.kuartil} />
          </div>
        </details>
      )}
    </>
  )
}
