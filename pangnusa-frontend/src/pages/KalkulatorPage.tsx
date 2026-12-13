import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Kartu } from '../components/Kartu'
import { useNcprData } from '../data/ncpr'
import { angka, useDaerahku, useDataDaerah } from '../data/daerah'

/** Standar perencanaan FSVA: 300 gram beras per orang per hari. */
const GRAM_PER_HARI = 300

export default function KalkulatorPage() {
  const [orang, setOrang] = useState(4)
  const kode = useDaerahku()
  const { data } = useNcprData()
  const mentah = useDataDaerah()
  const k = data.kabupaten.find((x) => x.kode_bps === kode)
  const harga = kode ? mentah?.kabupaten[String(kode)]?.harga['2026'] : undefined

  const kgBulan = orang * GRAM_PER_HARI * 30 / 1000
  const ubah = (n: number) => setOrang(Math.min(20, Math.max(1, n)))

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="text-[26px] font-bold tracking-tight text-[#142B3B]">Kebutuhan beras keluarga</h1>
      <p className="mt-1 text-[14px] text-[#64748B]">Berapa orang di rumahmu?</p>

      <Kartu className="mt-5 p-5">
        <div className="flex items-center justify-center gap-6">
          <button type="button" onClick={() => ubah(orang - 1)} aria-label="Kurangi satu orang" className="grid size-11 place-items-center rounded-full border border-[#D5DEE5] hover:bg-[#F1F5F8]">
            <Minus size={18} aria-hidden="true" />
          </button>
          <p className="min-w-[90px] text-center text-[40px] font-bold tabular-nums text-[#142B3B]" aria-live="polite">
            {orang}<span className="block text-[13px] font-semibold text-[#718697]">orang</span>
          </p>
          <button type="button" onClick={() => ubah(orang + 1)} aria-label="Tambah satu orang" className="grid size-11 place-items-center rounded-full border border-[#D5DEE5] hover:bg-[#F1F5F8]">
            <Plus size={18} aria-hidden="true" />
          </button>
        </div>
        <input type="range" min={1} max={20} value={orang} onChange={(e) => ubah(Number(e.target.value))} aria-label="Jumlah orang" className="mt-5 hidden w-full accent-[#087F8C] md:block" />

        <dl className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F1F7F8] p-4">
            <dt className="text-[12px] text-[#526778]">Beras per bulan</dt>
            <dd className="text-[24px] font-bold tabular-nums text-[#142B3B]">{angka(kgBulan)} kg</dd>
          </div>
          <div className="rounded-xl bg-[#F1F7F8] p-4">
            <dt className="text-[12px] text-[#526778]">Beras per tahun</dt>
            <dd className="text-[24px] font-bold tabular-nums text-[#142B3B]">{angka(kgBulan * 12)} kg</dd>
          </div>
          {harga && (
            <>
              <div className="rounded-xl bg-[#F1F7F8] p-4">
                <dt className="text-[12px] text-[#526778]">Biaya per bulan</dt>
                <dd className="text-[18px] font-bold tabular-nums text-[#142B3B]">Rp{angka(kgBulan * harga)}</dd>
              </div>
              <div className="rounded-xl bg-[#F1F7F8] p-4">
                <dt className="text-[12px] text-[#526778]">Biaya per tahun</dt>
                <dd className="text-[18px] font-bold tabular-nums text-[#142B3B]">Rp{angka(kgBulan * 12 * harga)}</dd>
              </div>
            </>
          )}
        </dl>
        {harga && k && (
          <p className="mt-3 text-[12px] leading-5 text-[#7A8C9B]">
            Biaya memakai harga beras medium rata-rata {k.provinsi} (Rp{angka(harga)}/kg, Agustus 2025–Juli 2026, PIHPS Bank Indonesia).
          </p>
        )}
        {!kode && <p className="mt-3 text-[12px] text-[#7A8C9B]"><Link to="/pilih" className="font-semibold text-[#087F8C]">Pilih daerahmu</Link> untuk melihat perkiraan biaya.</p>}
      </Kartu>

      <p className="mt-5 rounded-2xl bg-[#EEF2F5] p-4 text-[13px] leading-6 text-[#526778]">
        Hitungan ini memakai {GRAM_PER_HARI} gram beras per orang per hari, standar perencanaan pangan yang juga dipakai FSVA. Ini bukan anjuran porsi makan; kebutuhan tiap orang berbeda menurut usia dan kegiatan.
      </p>
    </div>
  )
}
