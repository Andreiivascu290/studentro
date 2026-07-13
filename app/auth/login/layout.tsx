import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Intră în cont' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
