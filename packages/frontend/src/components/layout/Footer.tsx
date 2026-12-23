import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-ivory-300 bg-ivory-100/60 mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-8 md:grid-cols-12 items-start">
          <div className="md:col-span-5 space-y-2.5">
            <p className="font-serif text-lg font-medium text-charcoal-900">CareCompanion Studio</p>
            <p className="text-sm text-charcoal-600 leading-relaxed max-w-sm">
              An independent educational training prototype designed for practicing calm,
              consent-centered care conversations with fictional virtual residents.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <p className="eyebrow">Navigate</p>
            <ul className="space-y-1.5 text-sm text-charcoal-600">
              <li>
                <Link to="/" className="hover:text-forest-800 transition-colors">
                  Scenario 01: Morning Care
                </Link>
              </li>
              <li>
                <Link to="/simulation" className="hover:text-forest-800 transition-colors">
                  Simulation Studio
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-forest-800 transition-colors">
                  Training Reflection
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="eyebrow">Notice</p>
            <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
              Margaret is a fictional character. No real resident data or photographs are used.
              Browser-based speech recognition (when integrated) may use external speech services
              operated by your browser vendor.
            </p>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-ivory-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-charcoal-500">
          <p>&copy; 2026 CareCompanion Studio &middot; Independent educational prototype.</p>
          <p>Phase 4 complete &mdash; AI dialogue, voice studio, evidence-based evaluation, and PDF reports.</p>
        </div>
      </div>
    </footer>
  )
}
