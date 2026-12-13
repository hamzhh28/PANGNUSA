import { useSyncExternalStore } from 'react'
import { useJson, type NCPRKabupaten } from './ncpr'

/** Kabupaten pilihan pengguna, disimpan di HP (localStorage) supaya tidak perlu login. */
const KUNCI = 'pangnusa-daerahku'
const pendengar = new Set<() => void>()

export function simpanDaerahku(kode: number) {
  localStorage.setItem(KUNCI, String(kode))
  pendengar.forEach((f) => f())
}

export function useDaerahku(): number | null {
  const nilai = useSyncExternalStore(
    (f) => { pendengar.add(f); return () => { pendengar.delete(f) } },
    () => localStorage.getItem(KUNCI),
  )
  return nilai ? Number(nilai) : null
}

/** Data mentah per kabupaten (public/data_daerah.json, dibuat buat_data_daerah.py). */
type TahunNilai = [number, number] | null
export interface DataDaerah {
  padi: Record<string, number>
  padi_janapr: Record<string, number>
  pangan_lain: Record<'ubi_kayu' | 'ubi_jalar' | 'sagu', TahunNilai>
  harga: Record<'2025' | '2026', number>
  harga_cv: number
  hujan: number
  hujan_rata: number
  suhu: number
  suhu_rata: number
  indikator: Record<string, TahunNilai>
  tetangga: number[]
}
export interface FileDataDaerah {
  meta: { oni: number; median: Record<string, number>; kuartil: Record<string, [number, number]> }
  kabupaten: Record<string, DataDaerah>
}

/** Tambahan: kalau gagal dimuat, halaman tetap menampilkan hasil ramalan. */
export const useDataDaerah = () => useJson<FileDataDaerah>('/data_daerah.json').data

export type StatusAwam = 'cukup' | 'belum_cukup' | 'perlu_diperhatikan' | 'membaik'

export const STATUS_AWAM: Record<StatusAwam, { label: string; warna: string; kalimat: string }> = {
  cukup: {
    label: 'Cukup', warna: 'bg-[#EAF6F0] text-[#23865C]',
    kalimat: 'Produksi pangan di sini cukup untuk penduduknya.',
  },
  belum_cukup: {
    label: 'Belum cukup', warna: 'bg-[#FCEEEE] text-[#B43B43]',
    kalimat: 'Sebagian pangan didatangkan dari daerah lain. Bukan berarti warganya kekurangan makan.',
  },
  perlu_diperhatikan: {
    label: 'Perlu diperhatikan', warna: 'bg-[#FFF4DF] text-[#A16B18]',
    kalimat: 'Sebelumnya cukup, kini diramal kurang. Sebagian pangan perlu didatangkan dari daerah lain.',
  },
  membaik: {
    label: 'Membaik', warna: 'bg-[#E6F1FB] text-[#2563A8]',
    kalimat: 'Sebelumnya kurang, kini diramal cukup.',
  },
}

const DARI_PERUBAHAN = {
  tetap_surplus: 'cukup', tetap_defisit: 'belum_cukup', masuk_defisit: 'perlu_diperhatikan', keluar_defisit: 'membaik',
} as const

/** Status bahasa awam dari ramalan FSVA 2027; kabupaten yang tidak diramal memakai FSVA 2026. */
export function statusAwam(k: NCPRKabupaten): StatusAwam | null {
  if (k.diramal && k.perubahan_status) return DARI_PERUBAHAN[k.perubahan_status]
  const resmi = k.ncpr_resmi?.['FSVA 2026']
  return resmi == null ? null : resmi >= 1 ? 'belum_cukup' : 'cukup'
}

/** NCPR yang ditampilkan: ramalan FSVA 2027 bila ada, kalau tidak NCPR resmi FSVA 2026. */
export function ncprUtama(k: NCPRKabupaten): number | null {
  const ramalan = k.diramal ? k.ncpr_ramalan : null
  return typeof ramalan === 'number' && Number.isFinite(ramalan) ? ramalan : k.ncpr_resmi?.['FSVA 2026'] ?? null
}

/** Kecukupan = 100 ÷ NCPR: produksi bersih dibanding kebutuhan konsumsi normatif penduduk. */
export function formatKecukupan(ncpr: number | null | undefined): string {
  if (typeof ncpr !== 'number' || !Number.isFinite(ncpr) || ncpr <= 0) return '—'
  if (ncpr >= 10) return '≤10%'
  const v = 100 / ncpr
  if (v > 999) return '>999%'
  // NCPR ≥ 1 (defisit) tidak boleh tampil sebagai 100% karena pembulatan.
  const tampil = ncpr >= 1 ? Math.min(v, 99.9) : v
  const d = tampil >= 95 && tampil <= 105 ? 1 : 0
  return `${tampil.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })}%`
}

/** Angka format Indonesia, misal 15.612 atau 28,4. */
export const angka = (v: number, d = 0) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
