import type { ReactNode } from 'react'

export function Kartu({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_4px_16px_rgba(20,43,59,.035)] ${className}`}>
      {children}
    </section>
  )
}
