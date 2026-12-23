import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { WelcomePage } from '@/pages/WelcomePage'
import { SimulationPage } from '@/pages/SimulationPage'
import { FeedbackPage } from '@/pages/FeedbackPage'
import { cn } from '@/utils/cn'

function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const isStudio = pathname === '/simulation'

  return (
    <div className="min-h-screen flex flex-col bg-ivory-50 text-charcoal-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-forest-800 focus:text-ivory-50 focus:shadow-elevated focus:outline-none focus:ring-2 focus:ring-terracotta-400"
      >
        Skip to main content
      </a>
      <Header />
      <main
        id="main-content"
        className={cn(
          'flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8',
          isStudio ? 'max-w-[1440px] py-4 sm:py-5' : 'max-w-6xl py-8 sm:py-12'
        )}
      >
        {children}
      </main>
      {!isStudio && <Footer />}
    </div>
  )
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/simulation" element={<SimulationPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
