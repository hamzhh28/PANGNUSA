import { useEffect, useState } from 'react'

/** Hasil ramalan dari public/ncpr_2027.json (diekspor notebook FT-Transformer). */
export type PerubahanStatus = 'masuk_defisit' | 'keluar_defisit' | 'tetap_defisit' | 'tetap_surplus'

export interface NCPRKabupaten {
  kode_bps: number
  nama: string
  provinsi: string
  diramal: boolean
  ncpr_resmi: Record<string, number | null>
  ncpr_ramalan?: number | null
  perubahan_status?: PerubahanStatus | null
  cek_data_produksi?: boolean
}

export interface Kinerja {
  diuji_pada: string
  akurasi_status_persen: number
  akurasi_status_jika_tidak_berubah_persen: number
  perubahan_status_sebenarnya: number
  perubahan_status_tertangkap: number
  mase: number
  mae: number
}

export interface NCPRData {
  meta: { edisi_ramalan: string; model?: string; kinerja?: Kinerja; kinerja_jan_apr?: Kinerja }
  kabupaten: NCPRKabupaten[]
}

const KOSONG: NCPRData = { meta: { edisi_ramalan: 'FSVA 2027' }, kabupaten: [] }

const angkaValid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 10

function statusNcpr(resmi: number, ramalan: number): PerubahanStatus {
  if (resmi < 1) return ramalan >= 1 ? 'masuk_defisit' : 'tetap_surplus'
  return ramalan < 1 ? 'keluar_defisit' : 'tetap_defisit'
}

/** Menolak JSON yang rusak atau tidak konsisten, supaya angka yang salah tidak tampil diam-diam. */
function validasi(v: unknown): NCPRData {
  const d = v as NCPRData
  if (!d?.meta || !Array.isArray(d.kabupaten) || d.kabupaten.length !== 416) throw new Error('Struktur ncpr_2027.json tidak sesuai.')
  for (const k of d.kabupaten) {
    const resmi = k.ncpr_resmi?.['FSVA 2026']
    if (!Number.isInteger(k.kode_bps) || !k.nama || !angkaValid(resmi) ||
      (k.diramal && (!angkaValid(k.ncpr_ramalan) || k.perubahan_status !== statusNcpr(resmi, k.ncpr_ramalan)))) {
      throw new Error(`Data tidak valid untuk ${k.nama ?? k.kode_bps}.`)
    }
  }
  return d
}

const hasil = new Map<string, unknown>()
const proses = new Map<string, Promise<unknown>>()

const apaAdanya = (v: unknown) => v

/** Unduh file JSON sekali, lalu dipakai ulang oleh semua halaman. `olah` harus fungsi tingkat modul (tidak dibuat ulang tiap render). */
export function useJson<T>(url: string, olah: (v: unknown) => T = apaAdanya as (v: unknown) => T) {
  const [state, setState] = useState(() => ({ data: (hasil.get(url) ?? null) as T | null, error: null as string | null }))
  useEffect(() => {
    if (hasil.has(url)) return
    let aktif = true
    if (!proses.has(url)) {
      proses.set(url, fetch(url)
        .then((r) => { if (!r.ok) throw new Error(`${url} tidak tersedia.`); return r.json() })
        .then((v) => { const d = olah(v); hasil.set(url, d); return d }))
    }
    proses.get(url)!.then(
      (d) => { if (aktif) setState({ data: d as T, error: null }) },
      (e: unknown) => { proses.delete(url); if (aktif) setState({ data: null, error: e instanceof Error ? e.message : 'Gagal memuat data.' }) },
    )
    return () => { aktif = false }
  }, [url, olah])
  return state
}

export function useNcprData() {
  const { data, error } = useJson('/ncpr_2027.json', validasi)
  return { data: data ?? KOSONG, loading: !data && !error, error }
}
