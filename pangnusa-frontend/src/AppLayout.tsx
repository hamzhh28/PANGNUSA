import { useEffect } from 'react'
import { ArrowLeftRight, Calculator, House, Info, Search } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useNcprData } from './data/ncpr'
import { useDaerahku } from './data/daerah'

const MENU = [
  { to: '/daerahku', label: 'Daerahku', icon: House },
  { to: '/kalkulator', label: 'Kalkulator', icon: Calculator },
  { to: '/jelajahi', label: 'Jelajahi', icon: Search },
  { to: '/tentang', label: 'Tentang', icon: Info },
]

/** Kerangka aplikasi: menu di atas untuk layar lebar, menu bawah untuk HP. */
export default function AppLayout() {
  const kode = useDaerahku()
  const { data } = useNcprData()
  const daerah = data.kabupaten.find((k) => k.kode_bps === kode)
  const { pathname } = useLocation()

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#1E293B]">
      <a href="#konten-utama" className="sr-only focus:not-sr-only fixed left-3 top-3 z-[70] rounded-lg bg-[#087F8C] px-4 py-3 text-sm font-bold text-white">
        Langsung ke konten utama
      </a>
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-8 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-[17px] font-bold tracking-wide text-[#087F8C]">
            <img src="/logo.png" alt="" className="size-7" /> PANGNUSA
          </Link>
          <nav aria-label="Menu utama" className="hidden gap-1 md:flex">
            {MENU.map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end
                className={({ isActive }) => `rounded-lg px-3 py-2 text-[14px] font-semibold ${isActive ? 'bg-[#EAF6F5] text-[#087F8C]' : 'text-[#526778] hover:bg-[#F1F5F8]'}`}
              >
                {m.label}
              </NavLink>
            ))}
          </nav>
          {daerah && (
            <Link to="/" aria-label="Ganti daerah" className="ml-auto flex max-w-[55%] items-center gap-2 rounded-lg border border-[#D5DEE5] px-3 py-1.5 text-[13px] font-semibold text-[#142B3B] hover:bg-[#F1F5F8]">
              <span className="truncate">{daerah.nama}</span>
              <ArrowLeftRight size={14} className="shrink-0" aria-hidden="true" />
            </Link>
          )}
        </div>
      </header>

      <main id="konten-utama" tabIndex={-1} className="mx-auto max-w-[1100px] px-4 pt-6 pb-24 outline-none sm:px-6 md:pb-12">
        <Outlet />
      </main>

      <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-[#E2E8F0] bg-white md:hidden">
        {MENU.map((m) => (
          <NavLink
            key={m.to}
            to={m.to}
            end
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-[#087F8C]' : 'text-[#7A8C9B]'}`}
          >
            <m.icon size={20} aria-hidden="true" />
            {m.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
