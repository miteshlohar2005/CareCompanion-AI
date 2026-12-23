import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/utils/cn'
import { Menu, X } from 'lucide-react'

const navItems = [
  { path: '/', label: 'Scenario' },
  { path: '/simulation', label: 'Studio' },
  { path: '/feedback', label: 'Reflection' },
]

function StudioWordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="6" fill="#173D34" />
        <path
          d="M9.5 22.5V13.5C9.5 10.186 12.186 7.5 15.5 7.5H16.5C19.814 7.5 22.5 10.186 22.5 13.5V22.5"
          stroke="#F7F4EC"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line x1="8" y1="22.5" x2="24" y2="22.5" stroke="#A8B9A5" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="16" cy="16" r="2.2" fill="#B97860" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[19px] font-medium tracking-[-0.01em] text-charcoal-900">
          CareCompanion
        </span>
        <span className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.26em] text-charcoal-500">
          Studio
        </span>
      </span>
    </span>
  )
}

export function Header() {
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-ivory-50/95 backdrop-blur-sm border-b border-ivory-300">
      <nav
        className={cn(
          'mx-auto px-4 sm:px-6 lg:px-8',
          location.pathname === '/simulation' ? 'max-w-[1440px]' : 'max-w-6xl'
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 rounded-md py-1"
            aria-label="CareCompanion Studio Home"
            onClick={() => setMobileMenuOpen(false)}
          >
            <StudioWordmark />
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <div className="flex items-center gap-6">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'relative py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 rounded-sm',
                      isActive
                        ? 'text-forest-800'
                        : 'text-charcoal-500 hover:text-charcoal-900'
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-forest-800"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                )
              })}
            </div>

            <span className="h-4 w-px bg-ivory-300" aria-hidden="true" />
            <span className="text-[11px] uppercase tracking-[0.14em] text-charcoal-500 whitespace-nowrap">
              Phase 2 &middot; AI Studio
            </span>
          </div>

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-charcoal-700 hover:bg-ivory-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-navigation" className="md:hidden border-t border-ivory-300 py-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center justify-between px-2 py-2.5 text-sm font-medium border-b border-ivory-200 last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700',
                    isActive ? 'text-forest-800' : 'text-charcoal-600'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-terracotta-500" aria-hidden="true" />
                  )}
                </Link>
              )
            })}
            <p className="pt-2 px-2 text-[11px] uppercase tracking-[0.14em] text-charcoal-500">
              Phase 2 &middot; Text AI active &middot; Voice pending
            </p>
          </div>
        )}
      </nav>
    </header>
  )
}
