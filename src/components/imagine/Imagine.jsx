import { useCallback, useEffect, useRef, useState } from 'react'
import { REDUZIR, RETRATO, limite, temWebgl, useMidia } from '../../utils/midia'
import { tocar } from '../../utils/som'
import { Abertura, Aura, Final, Forma, Ocean, Parado, Parede, Soda } from './Cenas'
import { CENAS, E, T0, TAU, TFIM, e, suave } from './tempo'

// O motion EMT Imagine como página: a rolagem é o tempo do filme (T) e o visitante faz o papel do cursor.
const TELAS = 14.5 // quanto se rola para atravessar o filme, em alturas de tela
const COM_3D = ['soda', 'ocean', 'forma', 'aura']
const DIAGONAL = '123.03deg' // o corte do filme anda na direção (1, 0.65)

// A seta do filme (cursor() em base.h), desenhada uma vez e usada como cursor do palco.
function seta() {
  const c = document.createElement('canvas')
  c.width = 44
  c.height = 56
  const g = c.getContext('2d')
  g.translate(13, 5)
  g.scale(0.62, 0.62)
  g.rotate(-0.29)
  g.beginPath()
  for (const [x, y] of [[0, 0], [0, 60], [14, 47], [24, 70], [37, 64.5], [27, 42], [48, 42]]) g.lineTo(x, y)
  g.closePath()
  g.lineJoin = 'round'
  g.lineWidth = 6
  g.strokeStyle = '#fff'
  g.shadowColor = 'rgba(25,25,36,.27)'
  g.shadowBlur = 7
  g.shadowOffsetY = 4
  g.stroke()
  g.shadowColor = 'transparent'
  g.fillStyle = '#101018'
  g.fill()
  return `url(${c.toDataURL()}) 13 5, auto`
}

// O canvas 3D de uma cena: nasce quando a cena se aproxima e morre quando ela fica longe.
function Tela({ tipo, telas, medida, aoFalhar }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    let vivo = true
    let motor
    const leve = window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4
    import('./cena').then(({ criar }) => {
      if (!vivo) return
      motor = criar(canvas, tipo, { leve })
      const { w, h, u } = medida.current
      motor.tamanho(w, h, u)
      telas.current[tipo] = motor
    }).catch(() => vivo && aoFalhar())
    const perdeu = (ev) => { ev.preventDefault(); aoFalhar() }
    canvas.addEventListener('webglcontextlost', perdeu)
    const mapa = telas.current
    return () => {
      vivo = false
      canvas.removeEventListener('webglcontextlost', perdeu)
      delete mapa[tipo]
      motor?.destruir()
    }
  }, [tipo, telas, medida, aoFalhar])
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
}

function Vivo({ retrato, aoFalhar }) {
  const raiz = useRef(null)
  const palco = useRef(null)
  const luz = useRef(null)
  const anel = useRef(null)
  const cenas = useRef({}) // nome → função que põe a cena no tempo T
  const telas = useRef({}) // nome → motor 3D
  const medida = useRef({ w: 1, h: 1, u: 1 })
  // o que a pessoa escolheu (null = a rolagem decide), e o arrasto que gira os objetos
  const pessoa = useRef({ sabor: null, tecido: null, som: null, arrasto: 0, puxando: false, x: 0, mx: 0, my: 0 })
  const [vivas, setVivas] = useState('')
  const [sabor, setSabor] = useState(0)
  const [tecido, setTecido] = useState(0)

  const reg = useCallback((nome, fn) => { cenas.current[nome] = fn }, [])

  const irPara = useCallback((T) => {
    const el = raiz.current
    const topo = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: topo + ((T - T0) / (TFIM - T0)) * (el.offsetHeight - palco.current.offsetHeight), behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const el = raiz.current
    const pl = palco.current
    const camadas = Object.fromEntries([...pl.querySelectorAll('[data-cena]')].map((c) => [c.dataset.cena, c]))
    const inicio = performance.now()
    const est = { T: 0, rel: 0, dt: 0, w: 1, h: 1, u: 1, retrato, mx: 0, my: 0, arrasto: 0, soda: null, forma: null, aura: { f: 0 } }
    // trocas discretas (sabor, tecido): tocam no relógio, com um giro inteiro do objeto
    const troca = { soda: { de: 0, para: 0, ini: -9, dur: 0.5, g0: 0, g1: 0 }, forma: { de: 0, para: 0, ini: -9, dur: 0.54, g0: 0, g1: 0 } }
    const visto = {}
    const estilo = {}
    let vivasAgora = ''
    let quadro = 0
    let lentos = 0
    let primeiro = true

    if (window.matchMedia('(pointer: fine)').matches) el.style.setProperty('--seta', seta())

    function medir() {
      const w = pl.clientWidth
      const h = pl.clientHeight
      const u = retrato ? Math.min(w / 1080, h / 1920) : Math.min(w / 1920, h / 1080)
      Object.assign(est, { w, h, u })
      medida.current = { w, h, u }
      el.style.setProperty('--u', `${u}px`)
      for (const t of Object.values(telas.current)) t.tamanho(w, h, u)
    }

    function trocar(tr, n, rel, avisar) {
      if (n === tr.para) return
      const k = E((rel - tr.ini) / tr.dur)
      const giro = tr.g0 + (tr.g1 - tr.g0) * k
      if (k >= 0.46) tr.de = tr.para
      tr.para = n
      tr.ini = rel
      tr.g0 = giro
      tr.g1 = (Math.floor(giro / TAU + 1e-4) + 1) * TAU
      if (tr.g1 - giro < Math.PI) tr.g1 += TAU
      avisar(n)
    }
    const andamento = (tr, rel) => {
      const k = E((rel - tr.ini) / tr.dur)
      return { de: tr.de, para: tr.para, k, giro: tr.g0 + (tr.g1 - tr.g0) * k }
    }

    // máscara da cena que entra e a luz na borda da troca (blendFrames() em dissolve.h)
    function por(nome, prop, valor) {
      const chave = nome + prop
      if (estilo[chave] === valor) return
      estilo[chave] = valor
      const s = (nome === 'luz' ? luz.current : camadas[nome]).style
      if (prop === 'mask') { s.maskImage = valor; s.webkitMaskImage = valor } else s[prop] = valor
    }
    function trocas() {
      const { T, w, h, u } = est
      const canto = Math.hypot(w, h) / 2
      let brilho = 'none'
      // 1. o círculo que abre a Soda a partir da palavra "assim?"
      if (T < 4.5) {
        const x = w / 2 + (retrato ? 125 : 200) * u
        const y = h / 2 + (retrato ? -28 : 24) * u
        const r = e(T, 3.66, 0.822) * Math.max(1590 * u, canto + Math.hypot(x - w / 2, y - h / 2) + 20)
        por('soda', 'mask', `radial-gradient(circle at ${x}px ${y}px, #000 ${Math.max(0, r - 6)}px, transparent ${r + 6}px)`)
        if (r > 1) brilho = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.max(0, r - 44 * u)}px, rgba(255,255,255,${0.36 * suave(r / (79 * u))}) ${r}px, transparent ${r + 44 * u}px)`
      } else por('soda', 'mask', 'none')
      // 2. a bolha que vira o oceano
      if (T < 9.28) {
        const k = e(T, 8.47, 0.81)
        const r = (55 + (canto / u + 70 - 55) * k) * u
        por('ocean', 'mask', `radial-gradient(circle at 50% 50%, #000 ${Math.max(0, r - 64 * u)}px, transparent ${r}px)`)
        if (T >= 8.47) brilho = `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, r - 150 * u)}px, rgba(255,255,255,${0.45 * suave(k * 24)}) ${Math.max(0, r - 45 * u)}px, rgba(255,255,255,${0.9 * suave(k * 24)}) ${r}px, transparent ${r + 30 * u}px)`
      } else por('ocean', 'mask', 'none')
      // 3. a faixa de luz que desce e traz a Forma
      if (T < 14.4) {
        const k = e(T, 13.27, 1.13)
        por('forma', 'mask', `linear-gradient(#000 ${(1.77 * k - 0.77) * h}px, transparent ${1.77 * k * h}px)`)
        const a = suave((1 - k) * 6) * suave(k * 6)
        const y = (1.77 * k - 0.385) * h
        if (T >= 13.27) brilho = `linear-gradient(transparent ${y - 0.3 * h}px, rgba(255,255,255,${a}) ${y}px, transparent ${y + 0.3 * h}px)`
      } else por('forma', 'mask', 'none')
      // 4 e 5. o corte em diagonal: Forma → Aura e Aura → parede
      for (const [nome, ini, dur] of [['aura', 18.73, 0.62], ['parede', 23.75, 0.53]]) {
        if (T >= ini + dur) { por(nome, 'mask', 'none'); continue }
        const k = e(T, ini, dur)
        const g = (2 * k - 1) * ((w / 2 + 0.65 * h / 2) / (2400 * u) + 0.25)
        const s = (v) => `calc(50% + ${2012.2 * v * u}px)`
        por(nome, 'mask', `linear-gradient(${DIAGONAL}, #000 ${s(g - 0.25)}, transparent ${s(g + 0.25)})`)
        if (T >= ini) brilho = `linear-gradient(${DIAGONAL}, transparent ${s(g - 0.3)}, rgba(255,255,255,${0.5 * suave((1 - k) * 9) * suave(k * 9)}) ${s(g)}, transparent ${s(g + 0.3)})`
      }
      por('luz', 'backgroundImage', brilho)
    }

    function desenhar(agora) {
      quadro = requestAnimationFrame(desenhar)
      const rel = (agora - inicio) / 1000
      // aparelho que não dá conta: uns 2 s seguidos abaixo de ~22 quadros por segundo e a página vira a versão parada.
      // Pausas longas (aba em segundo plano) não contam.
      const passo = rel - est.rel
      lentos = passo > 0.045 && passo < 0.25 ? lentos + 1 : 0
      if (lentos > 45) { window.scrollTo(0, 0); aoFalhar(); return }
      est.dt = Math.min(0.05, passo)
      est.rel = rel
      const caixa = el.getBoundingClientRect()
      const p = limite(-caixa.top / (caixa.height - est.h))
      // no topo da página a abertura toca sozinha; depois é a rolagem que manda
      const alvo = p > 0.0004 ? T0 + p * (TFIM - T0) : Math.min(rel, T0)
      // o filme persegue a rolagem em vez de copiá-la: a roda do mouse e o dedo andam aos trancos, e 1:1 isso vira tremor
      const T = est.T = primeiro ? alvo : est.T + (alvo - est.T) * (1 - Math.exp(-est.dt * 9))
      primeiro = false
      const eu = pessoa.current

      let nomes = ''
      for (const nome in CENAS) {
        const [ini, fim] = CENAS[nome]
        const v = T >= ini && T < fim
        if (visto[nome] !== v) { visto[nome] = v; camadas[nome].style.visibility = v ? 'visible' : 'hidden' }
        // o 3D de cada cena e as imagens da parede só existem perto da vez delas
        if ((COM_3D.includes(nome) && T > ini - 1.5 && T < fim + 1.2) || (nome === 'parede' && T > ini - 5)) nomes += `${nome} `
      }
      if (nomes !== vivasAgora) { vivasAgora = nomes; setVivas(nomes) }

      // escolhas: a da pessoa vale enquanto a cena está na tela; sem escolha, o filme segue o roteiro
      if (!visto.soda) eu.sabor = null
      if (!visto.forma) eu.tecido = null
      if (!visto.aura) eu.som = null
      trocar(troca.soda, eu.sabor ?? (T < 5.62 ? 0 : T < 6.9 ? 1 : 2), rel, setSabor)
      trocar(troca.forma, eu.tecido ?? (T < 15.62 ? 0 : T < 16.95 ? 1 : 2), rel, setTecido)
      est.soda = andamento(troca.soda, rel)
      est.forma = andamento(troca.forma, rel)
      est.aura.f += ((eu.som ?? (e(T, 20.57, 1.09) - e(T, 22.21, 0.8))) - est.aura.f) * Math.min(1, est.dt * 14)
      if (!eu.puxando) eu.arrasto *= Math.exp(-est.dt * 2.2)
      est.arrasto = eu.arrasto
      est.mx += (eu.mx - est.mx) * Math.min(1, est.dt * 5)
      est.my += (eu.my - est.my) * Math.min(1, est.dt * 5)

      for (const nome in CENAS) if (visto[nome]) cenas.current[nome]?.(est)
      trocas()
      for (const nome of COM_3D) if (visto[nome]) telas.current[nome]?.quadro(est)
    }

    const olho = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(quadro)
      if (en.isIntersecting) quadro = requestAnimationFrame(desenhar)
    })
    olho.observe(pl)
    window.addEventListener('resize', medir)
    medir()
    return () => {
      cancelAnimationFrame(quadro)
      olho.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [retrato, aoFalhar])

  // o cursor do filme: anel azul a cada clique, e arrastar para os lados gira o objeto da cena
  const aoApertar = (ev) => {
    const r = palco.current.getBoundingClientRect()
    anel.current.style.left = `${ev.clientX - r.left}px`
    anel.current.style.top = `${ev.clientY - r.top}px`
    anel.current.animate([{ scale: 0.1, opacity: 0.6 }, { scale: 1, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    if (ev.target.closest('a, button, input')) return
    Object.assign(pessoa.current, { puxando: true, x: ev.clientX })
  }
  const aoMover = (ev) => {
    const eu = pessoa.current
    const r = palco.current.getBoundingClientRect()
    if (ev.pointerType === 'mouse') { eu.mx = ((ev.clientX - r.left) / r.width) * 2 - 1; eu.my = ((ev.clientY - r.top) / r.height) * 2 - 1 }
    if (!eu.puxando) return
    eu.arrasto += (ev.clientX - eu.x) * 0.008
    eu.x = ev.clientX
  }
  const soltar = () => { pessoa.current.puxando = false }

  const tela = (tipo) => vivas.includes(tipo) && <Tela tipo={tipo} telas={telas} medida={medida} aoFalhar={aoFalhar} />
  const escolher = (qual, avisar) => (n) => { pessoa.current[qual] = n; avisar(n); tocar('pop') }

  return (
    <section ref={raiz} className="imagine relative" style={{ height: `${(TELAS + 1) * 100}svh` }} aria-label="EMT Imagine: imagine o seu site">
      <h1 className="sr-only">Já imaginou se o seu site fosse assim?</h1>
      <p className="sr-only">Passeio animado pelos sites-conceito Soda, Ocean, Forma e Aura, criados pela EMT. Role a página para avançar; o convite para criar o seu site está no fim.</p>
      <div ref={palco} className="palco" onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar}>
        <div className="fundo-palco" aria-hidden />
        <Abertura reg={reg} aoEntrar={() => irPara(5)} />
        <Soda reg={reg} retrato={retrato} sabor={sabor} aoEscolher={escolher('sabor', setSabor)} tela={tela('soda')} />
        <Ocean reg={reg} retrato={retrato} aoMergulhar={() => irPara(13.3)} tela={tela('ocean')} />
        <Forma reg={reg} retrato={retrato} tecido={tecido} aoEscolher={escolher('tecido', setTecido)} aoVer={() => irPara(19.6)} tela={tela('forma')} />
        <Aura reg={reg} retrato={retrato} aoMexer={(v) => { pessoa.current.som = v }} tela={tela('aura')} />
        <Parede reg={reg} retrato={retrato} carregar={vivas.includes('parede')} />
        <Final reg={reg} retrato={retrato} />
        <div ref={luz} className="luz" aria-hidden />
        {/* fica o filme inteiro: é a rolagem que faz o motion andar. No celular vai para a esquerda, longe do botão do WhatsApp */}
        <p aria-hidden className="pointer-events-none absolute bottom-8 left-5 flex items-center gap-2 rounded-full bg-noite/85 py-2.5 pr-3.5 pl-4 text-sm leading-none font-medium whitespace-nowrap text-white shadow-[0_8px_24px_-8px_rgba(6,10,18,0.5)] ring-1 ring-white/15 sm:left-1/2 sm:-translate-x-1/2 lg:py-3 lg:pr-4 lg:pl-5 lg:text-base">
          Continue rolando
          <svg className="h-3.5 w-3.5 animate-bounce" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 1.5v11M2.5 8 7 12.5 11.5 8" /></svg>
        </p>
        <span ref={anel} className="anel" aria-hidden />
      </div>
    </section>
  )
}

export default function Imagine() {
  const reduzir = useMidia(REDUZIR)
  const retrato = useMidia(RETRATO)
  const [falhou, setFalhou] = useState(false)
  const falhar = useCallback(() => setFalhou(true), [])
  // sem movimento ou sem WebGL: a mesma história, em quadros parados
  if (reduzir || falhou || !temWebgl()) return <Parado />
  return <Vivo retrato={retrato} aoFalhar={falhar} />
}
