import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { STEELFLOW_URL } from '../utils/links'

const sistemas = [
  ['EMT IA', '/ia'],
  ['EMT ERP', '/sistema-gestao'],
  ['EMT CRM', '/crm'],
  ['SteelFlow', STEELFLOW_URL],
  ['EMT Sites', '/sites'],
]
const links = [
  ['Como trabalhamos', '/#como-trabalhamos'],
  ['Sobre', '/#sobre'],
  ['Avaliações', '/#avaliacoes'],
]
const estilo = 'text-[0.95rem] text-gelo transition-colors hover:text-white'

function Item({ nome, destino, className, onClick }) {
  if (destino.startsWith('/')) return <Link to={destino} className={className} onClick={onClick}>{nome}</Link>
  return <a href={destino} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>{nome}</a>
}

function Suporte({ className }) {
  return <a href="/Suporte-EMT.exe" download="Suporte-EMT.exe" className={className}>Suporte</a>
}

export default function Navbar() {
  const [aberto, setAberto] = useState(false)
  const [rolou, setRolou] = useState(false)
  const [some, setSome] = useState(false)
  const ultimo = useRef(0)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const ver = () => {
      const y = window.scrollY
      setRolou(y > 24)
      // em /sites o menu sai da frente ao descer e volta ao subir
      setSome(y > ultimo.current && y > 120)
      ultimo.current = y
    }
    ver()
    window.addEventListener('scroll', ver, { passive: true })
    return () => window.removeEventListener('scroll', ver)
  }, [])

  useEffect(() => {
    if (!aberto) return
    const tecla = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = ''
    }
  }, [aberto])

  const fechar = () => setAberto(false)
  const solido = aberto
  // A página de Sites é o motion, com fundos claros: aqui o menu é uma pílula escura que flutua.
  const filme = pathname === '/sites' && !aberto

  return (
    <header className={`fixed z-50 text-claro transition-[translate,background-color] duration-300 ${solido ? 'bg-noite' : ''} ${filme ? `inset-x-3 top-3 rounded-full bg-noite/95 shadow-[0_12px_40px_-12px_rgba(6,10,18,0.55)] sm:inset-x-5 ${some ? '-translate-y-[calc(100%+1.5rem)]' : ''}` : 'inset-x-0 top-0'}`}>
      {!solido && !filme && <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-noite from-30% via-noite/80 via-65% to-transparent transition-opacity duration-300 ${rolou ? 'opacity-100' : 'opacity-0'}`} />}
      <nav className={`flex items-center gap-6 ${filme ? 'h-[60px] px-6 lg:px-9' : 'h-[76px] px-5 sm:px-8 lg:px-14'}`} aria-label="Principal">
        <Link to="/" onClick={() => { fechar(); if (pathname === '/' && !hash) window.scrollTo(0, 0) }} className="flex-1 text-2xl font-bold tracking-[-0.04em]">EMT</Link>
        <div className="hidden items-center gap-8 lg:flex">
          {/* abre no hover e no foco (teclado/toque), sem estado */}
          <div className="group relative">
            <button type="button" aria-haspopup="true" className={`${estilo} inline-flex h-11 items-center gap-1.5`}>
              Sistemas
              <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 transition-transform group-hover:rotate-180 group-focus-within:rotate-180"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
            <div className="invisible absolute left-1/2 top-full -translate-x-1/2 translate-y-1 opacity-0 transition duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              <div className="grid min-w-44 rounded-2xl border border-white/10 bg-noite p-2 shadow-2xl">
                {sistemas.map(([nome, destino]) => <Item key={nome} nome={nome} destino={destino} onClick={(e) => e.currentTarget.blur()} className={`${estilo} rounded-xl px-4 py-2.5 hover:bg-white/5`} />)}
              </div>
            </div>
          </div>
          {links.map(([nome, destino]) => <Item key={nome} nome={nome} destino={destino} className={estilo} />)}
          <Suporte className={estilo} />
        </div>
        {/* contrapeso do logo: mantém os links no centro */}
        <div className="hidden flex-1 lg:block" />
        <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="menu" className="-mr-2 px-2 py-3 font-medium lg:hidden">{aberto ? 'Fechar' : 'Menu'}</button>
      </nav>
      {aberto && (
        <div id="menu" className="flex h-[calc(100svh-76px)] flex-col overflow-y-auto px-5 pt-6 pb-10 sm:px-8 lg:hidden">
          {[...sistemas, ...links].map(([nome, destino]) => <Item key={nome} nome={nome} destino={destino} onClick={fechar} className="titulo py-3 text-4xl" />)}
          <Suporte className="mt-auto pt-10 pb-3 text-gelo" />
        </div>
      )}
    </header>
  )
}
