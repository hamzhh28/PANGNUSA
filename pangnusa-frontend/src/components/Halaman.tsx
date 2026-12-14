import { ChevronLeft, ChevronRight } from 'lucide-react'

const tombol = 'flex items-center gap-1 rounded-lg border border-[#D5DEE5] bg-white px-3 py-2 text-[13px] font-semibold text-[#142B3B] hover:bg-[#F1F5F8] disabled:opacity-40'

/** Pagination: Sebelumnya, "halaman / jumlah", Berikutnya. `ke` mulai dari 0; tidak tampil kalau cuma satu halaman. */
export default function Halaman({ ke, jumlah, pindah }: { ke: number; jumlah: number; pindah: (h: number) => void }) {
  if (jumlah <= 1) return null
  return (
    <nav aria-label="Halaman daftar kabupaten" className="mt-3 flex items-center justify-between gap-3">
      <button type="button" onClick={() => pindah(ke - 1)} disabled={ke === 0} className={tombol}>
        <ChevronLeft size={16} aria-hidden="true" /> Sebelumnya
      </button>
      <span className="text-[13px] tabular-nums text-[#526778]">{ke + 1} / {jumlah}</span>
      <button type="button" onClick={() => pindah(ke + 1)} disabled={ke === jumlah - 1} className={tombol}>
        Berikutnya <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  )
}
