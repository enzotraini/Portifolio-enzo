import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import WhatsAppButton from './components/WhatsAppButton'
import Home from './pages/Home'
import { tocar } from './utils/som'

const SitesPage = lazy(() => import('./pages/SitesPage'))
const SystemPage = lazy(() => import('./pages/SystemPage'))
const CrmPage = lazy(() => import('./pages/CrmPage'))
const IaPage = lazy(() => import('./pages/IaPage'))

function useInstantHashScroll() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    let frame = 0
    let tries = 0
    let settled = false
    let cancelled = false

    const run = () => {
      if (cancelled) return
      if (!hash) {
        window.scrollTo(0, 0)
        return
      }
      const el = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (el) {
        el.scrollIntoView({ block: 'start' })
        if (!settled) {
          settled = true
          frame = requestAnimationFrame(run)
        }
        return
      }
      if (tries < 45) {
        tries += 1
        frame = requestAnimationFrame(run)
      }
    }

    run()
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [pathname, hash])
}

function AppShell() {
  const location = useLocation()
  const isSitesPage = location.pathname === '/sites'
  useInstantHashScroll()

  // clique em link ou botão faz um "tap" curto
  useEffect(() => {
    const clicou = (e) => e.target.closest('a, button') && tocar('tap')
    document.addEventListener('click', clicou)
    return () => document.removeEventListener('click', clicou)
  }, [])

  return (
    <>
      <Navbar />
      {!isSitesPage && <WhatsAppButton />}
      <main className={`relative z-10 w-full max-w-[100vw] ${isSitesPage ? 'bg-[var(--color-void)]' : 'overflow-x-clip bg-noite'}`}>
        <Suspense fallback={<div className="min-h-svh" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sites" element={<SitesPage />} />
            <Route path="/projetos" element={<Navigate to="/sites" replace />} />
            <Route path="/sistema-gestao" element={<SystemPage />} />
            <Route path="/crm" element={<CrmPage />} />
            <Route path="/ia" element={<IaPage />} />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}

function App() {
  return <AppShell />
}

export default App
