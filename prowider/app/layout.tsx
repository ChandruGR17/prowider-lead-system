import type { Metadata } from 'next'
import './globals.css'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Prowider — Lead Distribution System',
  description: 'Smart lead distribution for service providers',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="navbar">
          <div className="nav-brand">
            <span className="brand-mark">◈</span>
            <span className="brand-name">PROWIDER</span>
          </div>
          <div className="nav-links">
            <Link href="/" className="nav-link">Home</Link>
            <Link href="/request-service" className="nav-link nav-cta">Request Service</Link>
            <Link href="/dashboard" className="nav-link">Dashboard</Link>
            <Link href="/test-tools" className="nav-link nav-dev">Dev Tools</Link>
          </div>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  )
}
