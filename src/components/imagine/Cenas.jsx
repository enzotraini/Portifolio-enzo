import { useEffect, useRef } from 'react'
import { getWhatsAppUrl } from '../../utils/whatsapp'
import { T0, TAU, e, fast, hex, lin, rand01, rgba, span, spring, tint } from './tempo'

// As cenas do motion EMT Imagine em HTML. Posições, tamanhos, cores e tempos vêm do código do filme
// (bookends.h, soda.h, ocean.h, forma.h, aura.h, gallery.h); `r` são os valores da versão 9:16.

export const MENSAGEM = 'Olá! Tenho interesse na criação de um site profissional e gostaria de um orçamento.'
const TINTA = '#191924'
const CINZA = '#505e76'
const AZUL = '#385af6'

// O filme usa as fontes do macOS (SF, Baskerville, Arial Rounded). Onde elas existem, usamos as mesmas;
// onde não, as equivalentes da web, com o tamanho acertado para ocupar a mesma largura.
const lapis = document.createElement('canvas').getContext('2d')
const largura = (fonte) => { lapis.font = fonte; return lapis.measureText('assim? Dive').width }
const temFonte = (familia, estilo = '') => largura(`${estilo} 72px "${familia}", monospace`) !== largura(`${estilo} 72px monospace`)
const BASK = temFonte('Baskerville', 'italic')
const ARR = temFonte('Arial Rounded MT Bold')
// e: escala do tamanho; k: entreletra extra (em); base: do topo da linha (entrelinha 1) até a linha de base (em)
const METRICA = {
  g: { e: 0.95, k: -0.025, base: 0.86, classe: '' },
  s: BASK ? { e: 1, k: 0, base: 0.815, classe: 'serifa' } : { e: 0.91, k: 0, base: 0.855, classe: 'serifa' },
  i: BASK ? { e: 1, k: 0, base: 0.815, classe: 'serifa italic' } : { e: 0.82, k: -0.015, base: 0.855, classe: 'serifa italic' },
  r: ARR ? { e: 1, k: 0, base: 0.87, classe: 'redonda' } : { e: 1.1, k: 0, base: 0.865, classe: 'redonda' },
}
// altura das maiúsculas das fontes do filme: head() posiciona pelo topo delas
const CAIXA_ALTA = { g: 0.705, s: 0.662, i: 0.662, r: 0.728 }

const un = (v) => `calc(${v} * var(--u))`

/**
 * Um texto do filme. `de="txt"`: y é o topo da linha, como em txt(); `de="head"`: y é o topo das maiúsculas, como em head().
 * `al`: 0 esquerda, 0.5 centro, 1 direita. `k`: entreletra em em. `r`: [x, y, tamanho] em retrato.
 */
function F({ x, y, s = 26, r, de = 'txt', fonte = 'g', al = 0, p = 400, k, cor, className = '', style, children, ...resto }) {
  const m = METRICA[fonte]
  const topo = (yy, ss) => yy + ((de === 'txt' ? 0.955 : CAIXA_ALTA[fonte]) - m.base * m.e) * ss
  // as variáveis de retrato são herdadas no CSS: cada elemento grava as suas, para não pegar as do pai
  const [rx, ry, rs = s] = r ?? [x, y]
  const est = { '--x': x, '--y': topo(y, s), '--s': s * m.e, '--rx': rx, '--ry': topo(ry, rs), '--rs': rs * m.e, fontWeight: p, letterSpacing: `${(k ?? (s > 55 ? -0.034 : -0.009)) / m.e + m.k}em`, color: cor, ...style }
  return <span className={`f ${al === 0.5 ? 'f-c' : al === 1 ? 'f-d' : ''} ${m.classe} ${className}`} style={est} {...resto}>{children}</span>
}

// Um ponto do quadro: os filhos se posicionam a partir dele, e ele cresce e gira em torno de si.
function Ancora({ x, y, r, className = '', style, children, ...resto }) {
  const [rx, ry] = r ?? [x, y]
  return <span className={`f ${className}`} style={{ '--x': x, '--y': y, '--rx': rx, '--ry': ry, transformOrigin: '0 0', ...style }} {...resto}>{children}</span>
}

// pill() do filme. `r`: [x, y, largura, altura, tamanho] em retrato. Com onClick vira botão de verdade.
function Pilula({ x, y, w, h, s = 25, r, fundo, cor, onClick, children, ...resto }) {
  const e2 = METRICA.g.e
  const [rx, ry, rw, rh, rs = s] = r ?? [x, y, w, h]
  const est = { '--x': x, '--y': y, '--w': w, '--h': h, '--s': s * e2, '--rx': rx, '--ry': ry, '--rw': rw, '--rh': rh, '--rs': rs * e2, background: fundo, color: cor, letterSpacing: '-0.03em' }
  const Marca = onClick ? 'button' : 'span'
  return <Marca type={onClick ? 'button' : undefined} onClick={onClick} className="f pilula" style={est} {...resto}>{children}</Marca>
}

// o menu de mentira de cada marca: só enfeite, fora do leitor de tela
function Menu({ itens, ...resto }) {
  return <F s={26} al={0.5} p={500} className="so-paisagem flex" style={{ gap: '2.4em' }} aria-hidden {...resto}>{itens.map((i) => <span key={i}>{i}</span>)}</F>
}

// swatches() do filme: três bolinhas, a escolhida ganha o anel
function Amostras({ x, y, r, cores, nomes, atual, aoEscolher }) {
  return cores.map((cor, j) => (
    <button key={cor} type="button" aria-label={nomes[j]} aria-pressed={j === atual} onClick={() => aoEscolher(j)} className="f amostra" style={{ '--x': x + j * 98 - 40, '--y': y - 40, '--rx': r[0] + j * 98 - 40, '--ry': r[1] - 40, '--cor': cor }} />
  ))
}

function Bolhas({ lista, dur, tom, a }) {
  return lista.map((b, i) => <span key={i} className="orb sobe" style={{ '--x': b.x, '--rx': b.rx, '--d': b.d, '--dur': `${dur}s`, '--atraso': `${-dur * (1 - b.fase)}s`, '--tom': tom, '--a': a }} />)
}

// Guarda os elementos que cada cena mexe a cada quadro.
function usePecas() {
  const pecas = useRef({})
  const pega = (nome) => (el) => { pecas.current[nome] = el }
  return [pecas, pega]
}
const mover = (el, x, y, extra = '') => { el.style.transform = `translate(calc(${x} * var(--u)), calc(${y} * var(--u))) ${extra}` }

/* ───────────── Abertura: a busca que vira janela (intro() em bookends.h) ───────────── */

const FRASE = 'Já imaginou se o seu site...'

export function Abertura({ reg, aoEntrar }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    let letras = -1
    reg('abertura', ({ T, retrato }) => {
      const d = pecas.current
      const s = spring(T, 0.445, 0.91), fim = e(T, 2.55, 0.61), z = e(T, 3.72, 0.78)
      const a = fast(T, 0.355, 0.43)
      d.toque.style.scale = a
      d.toque.style.opacity = T < 0.82 ? (1 - a) * 0.58 : 0

      d.caixa.style.opacity = s > 0.001 ? 1 : 0
      d.caixa.style.setProperty('--w', retrato ? 1240 * s + 45 * fim + 220 * z : 1240 * s + 322 * fim + 399 * z)
      d.caixa.style.setProperty('--h', retrato ? 198 * s + 902 * fim + 390 * z : 198 * s + 622 * fim + 301 * z)
      d.caixa.style.setProperty('--r', Math.max(0, 99 * s - 47 * fim - 51 * z))

      d.busca.style.visibility = T < 3.08 ? 'inherit' : 'hidden'
      d.busca.style.scale = Math.max(0.001, s)
      d.busca.style.opacity = s > 0.001 ? 1 - fim : 0
      const n = Math.min(FRASE.length, Math.floor(lin(T, 0.838, 1.45) * FRASE.length + 0.36))
      if (n !== letras) { letras = n; d.texto.textContent = FRASE.slice(0, n) }
      d.cursor.style.opacity = T > 0.76 ? '' : 0
      d.cursor.classList.toggle('pisca', n === FRASE.length && T <= T0)
      d.botao.style.scale = 1 - 0.119 * span(T, 2.37, 2.68, 0.14)

      const janela = fim * (1 - z)
      d.janela.style.opacity = janela
      d.grande.style.opacity = janela
      d.grande.style.visibility = fim > 0 ? 'inherit' : 'hidden'
      d.grande.style.scale = 1 + 0.37 * z
      const k = fast(T, 2.67, 0.54)
      mover(d.fosse, 0, 132 * (1 - k))
      d.fosse.style.opacity = k
      d.assim.style.scale = Math.max(0.002, spring(T, 2.89, 0.76))
    })
  }, [reg, pecas])

  return (
    <div data-cena="abertura" className="camada">
      <div className="quadro">
        <div className="deitado">
          <span ref={pega('toque')} className="anel" style={{ left: un(960), top: un(538) }} aria-hidden />
          <div ref={pega('caixa')} className="caixa" style={{ '--w': 0, '--h': 0, '--r': 0 }} aria-hidden>
            <div ref={pega('janela')}>
              {['#ff9283', '#ffd16b', '#6ec998'].map((cor, j) => <span key={cor} className="f rounded-full" style={{ '--x': 46 + j * 34, '--y': 42, width: un(20), height: un(20), background: cor }} />)}
              <span className="f" style={{ '--x': 7, '--y': 104, right: un(7), height: un(1.8), background: 'rgba(25,25,36,.09)' }} />
              <span className="absolute inset-x-0 text-center" style={{ top: un(32), fontSize: un(29.5), lineHeight: 1, letterSpacing: '-0.03em', color: CINZA }}>{FRASE}</span>
            </div>
          </div>

          <div ref={pega('busca')} className="grupo">
            <svg aria-hidden className="f" style={{ '--x': 399, '--y': 497, width: un(100), height: un(100) }} viewBox="0 0 100 100" fill="none" stroke={CINZA} strokeLinecap="round">
              <circle cx="40" cy="40" r="25" strokeWidth="6" /><path d="M58 59 77 78" strokeWidth="7" />
            </svg>
            <F x={532} y={497} s={65} k={-0.035} cor={TINTA} aria-hidden><span ref={pega('texto')} /><span ref={pega('cursor')} className="cursor-texto" /></F>
            {/* a seta azul é o primeiro clique do filme: aqui quem clica é o visitante */}
            <button ref={pega('botao')} type="button" onClick={aoEntrar} aria-label="Entrar no motion" className="f grid place-items-center rounded-full" style={{ '--x': 1407, '--y': 470, width: un(140), height: un(140), background: AZUL }}>
              <svg aria-hidden viewBox="-35 -35 70 70" fill="none" stroke="#fff" strokeWidth="5.1" strokeLinecap="round" style={{ width: un(70), height: un(70) }}><path d="M-27 0H27M4.9-22.1 27 0 4.9 22.1" /></svg>
            </button>
          </div>

          <Ancora ref={pega('grande')} x={960} y={548} aria-hidden>
            <F ref={pega('fosse')} x={-473} y={-119} s={188} p={500} k={-0.0585} cor={TINTA}>fosse</F>
            <Ancora ref={pega('assim')} x={189} y={0}>
              <F x={0} y={-93} s={226} de="head" fonte="i" al={0.5} k={-0.04} cor={AZUL}>assim?</F>
            </Ancora>
          </Ancora>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Soda: "Open happiness." (soda.h) ───────────── */

const SABORES = ['Laranja', 'Limão', 'Framboesa']
const SODA = { claro: [0xffeec9, 0xf8ffcc, 0xffdeeb], escuro: [0xffa35e, 0xbddd59, 0xff82aa], fg: [0x9e2b10, 0x245925, 0x991539], bolinha: ['#ff6916', '#93ca1d', '#f52863'] }
const BOLHAS_SODA = Array.from({ length: 32 }, (_, i) => ({ x: 873 + rand01(i + 123) * 1120, rx: rand01(i + 123) * 1120, d: 2 * (5 + rand01(310 + i) * 29), fase: ((2450 + rand01(i + 12) * 1300) % 1270) / 1270 }))

export function Soda({ reg, sabor, aoEscolher, tela }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    let cores = ''
    reg('soda', ({ T, soda }) => {
      const d = pecas.current
      const p = fast(T, 4.01, 0.83), sobe = fast(T, 4.09, 0.72)
      mover(d.pagina, -500 * (1 - p), 0)
      mover(d.titulo, 0, 97 * (1 - sobe))
      d.titulo.style.opacity = sobe
      // a página troca de cor junto com a lata
      const tom = (lista) => hex(tint(lista[soda.de], lista[soda.para], soda.k))
      const agora = `${tom(SODA.fg)}${tom(SODA.claro)}${tom(SODA.escuro)}`
      if (agora !== cores) {
        cores = agora
        d.raiz.style.setProperty('--fg', tom(SODA.fg))
        d.raiz.style.setProperty('--claro', tom(SODA.claro))
        d.raiz.style.setProperty('--escuro', tom(SODA.escuro))
      }
      // a bolha que cresce no meio e vai virar o oceano
      d.bolha.style.scale = T > 7.72 ? spring(T, 7.72, 0.75) : 0
    })
  }, [reg, pecas])

  return (
    <div ref={pega('raiz')} data-cena="soda" className="camada" style={{ '--fg': '#9e2b10', '--claro': '#ffeec9', '--escuro': '#ffa35e', color: 'var(--fg)' }}>
      <div className="soda-fundo" aria-hidden />
      <div aria-hidden><Bolhas lista={BOLHAS_SODA} dur={16.93} tom="255,255,255" a={0.71} /></div>
      <div className="quadro">
        <div ref={pega('pagina')} className="grupo">
          <svg aria-hidden className="f" style={{ '--x': 91, '--y': 50, '--rx': 70, '--ry': 238, width: un(76), height: un(76) }} viewBox="-38 -38 76 76" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-32V32" transform={`rotate(${(i * 180) / 8})`} />)}
            <circle r="22.4" fill="currentColor" stroke="none" />
          </svg>
          <F x={177} y={44} r={[156, 232]} s={64} p={900} k={-0.073} aria-hidden>SODA.</F>
          <Menu x={962} y={72} itens={['Sabores', 'Ingredientes', 'Nossa história']} />
          <Pilula x={1561} y={51} w={257} h={72} r={[695, 239, 267, 76]} fundo="var(--fg)" cor="#fff" aria-hidden>Onde encontrar</Pilula>

          <div ref={pega('titulo')} className="grupo">
            {/* o título é desenhado em pedaços (e muda entre paisagem e retrato): o leitor de tela recebe ele inteiro */}
            <h2 className="sr-only" lang="en">Open happiness. Natural. Fresh. Different.</h2>
            <F x={97} y={291} r={[527, 396, 112]} s={187} de="head" fonte="r" k={-0.064} className="r-centro" aria-hidden>Open<span className="hidden portrait:inline"> happiness.</span></F>
            <F x={97} y={460} s={167} de="head" fonte="r" k={-0.066} className="so-paisagem" aria-hidden>happiness.</F>
            <F x={107} y={659} r={[527, 524, 39]} s={41} p={500} className="r-centro" aria-hidden>Natural. Fresh. Different.</F>
            <Amostras x={149} y={851} r={[265, 1423]} cores={SODA.bolinha} nomes={SABORES} atual={sabor} aoEscolher={aoEscolher} />
            <F x={425} y={824} r={[564, 1396]} s={40} p={600} aria-live="polite">{SABORES[sabor]}</F>
          </div>
        </div>
        <span ref={pega('bolha')} className="orb" style={{ '--d': 114, top: `calc(50% - ${un(57)})`, left: `calc(50% - ${un(57)})`, scale: 0, '--a': 1 }} aria-hidden />
      </div>
      {tela}
    </div>
  )
}

/* ───────────── Ocean: "Dive into another world." (ocean.h) ───────────── */

const BOLHAS_OCEAN = Array.from({ length: 22 }, (_, j) => ({ x: 930 + rand01(j * 25) * 980, rx: rand01(j * 25) * 1080, d: 2 * (7 + 24 * rand01(j + 103)), fase: ((3710 + rand01(j + 48) * 1360) % 1320) / 1320 }))

export function Ocean({ reg, aoMergulhar, tela }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    reg('ocean', ({ T, retrato }) => {
      const d = pecas.current
      const z = e(T, 12.64, 1.31) // o mergulho
      mover(d.menu, 0, (retrato ? -418 : -350) * z)
      mover(d.titulo, 0, -1180 * z + 87 * (1 - fast(T, 9, 0.7)))
      mover(d.bolhas, 0, -460 * z)
    })
  }, [reg, pecas])

  return (
    <div data-cena="ocean" className="camada text-white">
      <div className="ocean-fundo" aria-hidden />
      {tela}
      <div ref={pega('bolhas')} className="absolute inset-0" aria-hidden><Bolhas lista={BOLHAS_OCEAN} dur={8.15} tom="82,236,253" a={0.58} /></div>
      <div className="quadro">
        <div ref={pega('menu')} className="grupo" aria-hidden>
          <svg className="f" style={{ '--x': 90, '--y': 44, '--rx': 72, '--ry': 241, width: un(78), height: un(56) }} viewBox="90 44 78 56" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
            {[0, 11, 22].map((dy) => <path key={dy} d={`M96 ${65 + dy}C121 ${37 + dy} 139 ${88 + dy} 162 ${65 + dy}`} />)}
          </svg>
          <F x={182} y={48} r={[164, 245]} s={44} p={500} k={0.09}>OCEAN</F>
          <Menu x={965} y={58} p={450} itens={['O aquário', 'Animais', 'Experiências']} />
          <Pilula x={1604} y={42} w={207} h={67} r={[760, 239, 207, 67]} fundo="#fff" cor="#00465c">Ingressos&nbsp;&nbsp;↗</Pilula>
          <span className="f linha" style={{ '--x': 97, '--y': 146, '--rx': 79, '--ry': 343, '--w': 1717, '--rw': 887, height: '1px', background: 'rgba(255,255,255,.39)' }} />
        </div>
        <div ref={pega('titulo')} className="grupo">
          <h2 className="sr-only" lang="en">Dive into another world.</h2>
          <F x={106} y={285} r={[520, 407, 144]} s={164} de="head" fonte="s" k={-0.03} className="r-centro" aria-hidden>Dive into</F>
          <F x={104} y={440} r={[520, 546, 151]} s={184} de="head" fonte="i" k={-0.033} className="r-centro" aria-hidden>another<span className="hidden portrait:inline"> world.</span></F>
          <F x={108} y={611} s={176} de="head" fonte="s" k={-0.034} className="so-paisagem" aria-hidden>world.</F>
          <Pilula x={108} y={839} w={343} h={82} s={26} r={[317, 1375, 406, 94, 32]} fundo="#fff" cor="#06475d" onClick={aoMergulhar}>Explorar o aquário&nbsp;&nbsp;↓</Pilula>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Forma: "Less, but better." (forma.h) ───────────── */

const TECIDOS = ['Areia', 'Sálvia', 'Lavanda']
const MARROM = '#362d24'

export function Forma({ reg, tecido, aoEscolher, aoVer, tela }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    reg('forma', ({ T }) => {
      const d = pecas.current
      const q = fast(T, 13.92, 0.86), zoom = e(T, 18, 1.04)
      d.pagina.style.scale = 1 + zoom * 7.5 // a câmera entra no tecido
      mover(d.bloco, 0, 46 * (1 - q))
      d.bloco.style.opacity = q * (1 - e(T, 18.04, 0.31))
      d.bloco.style.pointerEvents = zoom > 0.02 ? 'none' : ''
    })
  }, [reg, pecas])

  return (
    <div data-cena="forma" className="camada" style={{ color: MARROM, background: '#d0c2b3' }}>
      <div className="forma-parede" aria-hidden />
      <div className="forma-chao" aria-hidden />
      <div ref={pega('pagina')} className="quadro">
        <F x={94} y={69} r={[76, 238]} s={65} de="head" fonte="s" k={-0.058} aria-hidden>forma<span style={{ marginLeft: '0.12em' }}>.</span></F>
        <Menu x={950} y={76} p={400} itens={['Coleção', 'Materiais', 'Estúdio']} />
        <F x={1815} y={76} r={[971, 247, 34]} s={27} al={1} p={450} aria-hidden>Sacola (0)</F>
        <span aria-hidden className="f linha" style={{ '--x': 99, '--y': 164, '--rx': 79, '--ry': 330, '--w': 1720, '--rw': 892, height: un(1.5), background: 'rgba(54,45,36,.49)' }} />

        <div ref={pega('bloco')} className="grupo">
          <F x={1111} y={252} r={[520, 382, 27]} s={24} p={450} k={0.129} className="r-centro">POLTRONA&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;N° 01</F>
          <h2 className="sr-only" lang="en">Less, but better.</h2>
          <F x={1102} y={341} r={[153, 448, 139]} s={141} de="head" fonte="s" k={-0.0426} aria-hidden>Less, but</F>
          <F x={1102} y={467} r={[612, 448, 148]} s={160} de="head" fonte="i" k={-0.0375} aria-hidden>better.</F>
          <F x={1112} y={641} r={[520, 582, 35]} s={32} className="r-centro">Bouclé natural e madeira maciça.</F>
          <Amostras x={1147} y={772} r={[128, 1425]} cores={['#e0c7a7', '#82916a', '#aa9fc3']} nomes={TECIDOS} atual={tecido} aoEscolher={aoEscolher} />
          <F x={1426} y={752} r={[410, 1403, 33]} s={31} p={450} aria-live="polite">{TECIDOS[tecido]}</F>
          <Pilula x={1107} y={877} w={289} h={76} s={27} r={[642, 1384, 292, 82]} fundo={MARROM} cor="#fff" onClick={aoVer}>Ver detalhes&nbsp;&nbsp;&nbsp;↗</Pilula>
        </div>
        <div className="so-paisagem" aria-hidden>
          <F x={99} y={975} s={28} de="head" fonte="s">01</F>
          <span className="f" style={{ '--x': 149, '--y': 987, width: un(145), height: '1px', background: MARROM }} />
          <F x={318} y={975} s={28} de="head" fonte="s">03</F>
        </div>
      </div>
      {tela}
    </div>
  )
}

/* ───────────── Aura: "Feel every detail." (aura.h) ───────────── */

const ROXO = '#251e49'

export function Aura({ reg, aoMexer, tela }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    reg('aura', ({ T, rel, u, w, h, retrato, aura }) => {
      const d = pecas.current
      const chega = fast(T, 19, 0.93), aparece = e(T, 19.14, 0.44), f = aura.f
      d.pagina.style.opacity = aparece
      mover(d.bloco, -70 * (1 - chega), 0)
      d.bloco.style.setProperty('--f', f)
      if (document.activeElement !== d.som) d.som.value = f

      // a onda sonora atrás do texto e as barrinhas do som (waveform() e o laço das barras em aura())
      const tela2d = d.onda
      const dpr = Math.min(window.devicePixelRatio, 2)
      if (tela2d.width !== Math.round(w * dpr) || tela2d.height !== Math.round(h * dpr)) { tela2d.width = Math.round(w * dpr); tela2d.height = Math.round(h * dpr) }
      const g = tela2d.getContext('2d')
      g.setTransform(dpr * u, 0, 0, dpr * u, (w / 2) * dpr, (h / 2) * dpr)
      const meia = w / 2 / u, alta = h / 2 / u
      g.clearRect(-meia, -alta, meia * 2, alta * 2)
      const [ox, oy] = retrato ? [142 - 540, 1012 - 960] : [640 - 960, 624 - 540]
      const fase = rel * 4.32, amp = 40 + 160 * f
      g.strokeStyle = rgba(0x8d70fb, (0.35 + 0.65 * f) * 0.39)
      g.lineWidth = 1.75
      for (let j = -13; j <= 13; j++) {
        g.beginPath()
        for (let x = -meia - 20; x <= meia + 20; x += 20) {
          const X = x - ox
          g.lineTo(x, oy + j * 4 + amp * (Math.sin(X * 0.008 + fase + 0.039 * j) + 0.33 * Math.cos(X * 0.013 - fase)) * (0.62 + 0.38 * Math.cos(X * 0.004 + 0.12 * j)))
        }
        g.stroke()
      }
      const [bx, by] = retrato ? [278 - 540 - 70 * (1 - chega), 1510 - 960] : [112 - 960 - 70 * (1 - chega), 885 - 540]
      g.fillStyle = rgba(0x8055e9, 0.84 * aparece)
      for (let j = 0; j < 36; j++) {
        const alt = 4 + (8 + 29 * f) * Math.cos(rel * 4.1 + j * 0.57) ** 2 * Math.abs(Math.sin(j * 0.153))
        g.beginPath()
        g.roundRect(bx + j * 14, by - alt, 5, alt * 2, 2.5)
        g.fill()
      }
    })
  }, [reg, pecas])

  return (
    <div data-cena="aura" className="camada" style={{ color: ROXO }}>
      <div className="aura-fundo" aria-hidden />
      <canvas ref={pega('onda')} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
      <div ref={pega('pagina')} className="quadro">
        {[-2, -1, 0, 1, 2].map((i) => <span key={i} aria-hidden className="f" style={{ '--x': 116 + 11 * i, '--y': 80 - (2 - Math.abs(i)) * 8, '--rx': 98 + 11 * i, '--ry': 261 - (2 - Math.abs(i)) * 8, width: un(7), height: un(19 + (2 - Math.abs(i)) * 16), borderRadius: un(4), background: ROXO }} />)}
        <F x={165} y={43} r={[147, 224]} s={62} p={800} k={-0.048} aria-hidden>aura</F>
        <Menu x={992} y={72} s={25} p={450} itens={['Visão geral', 'Tecnologia', 'Especificações']} />
        <Pilula x={1627} y={52} w={190} h={70} r={[745, 233, 223, 78, 29]} fundo={ROXO} cor="#fff" aria-hidden>Comprar&nbsp;&nbsp;↗</Pilula>

        <div ref={pega('bloco')} className="grupo" style={{ '--f': 0 }}>
          <F x={106} y={241} r={[522, 383, 27]} s={25} p={600} k={0.12} cor="#6d53aa" className="r-centro">AURA&nbsp;&nbsp;/&nbsp;&nbsp;01</F>
          <h2 className="sr-only" lang="en">Feel every detail.</h2>
          <F x={96} y={291} r={[126, 445, 121]} s={133} p={550} k={-0.06} aria-hidden>Feel every</F>
          <F x={95} y={416} r={[613, 445, 121]} s={151} p={600} k={-0.06} cor="#6b46db" aria-hidden>detail.</F>
          <label htmlFor="som-imersivo"><F x={106} y={700} r={[522, 1342, 33]} s={29} p={450} className="r-centro">Som imersivo</F></label>
          <input ref={pega('som')} id="som-imersivo" type="range" min="0" max="1" step="0.001" defaultValue="0" className="som" style={{ '--x': 109, '--y': 793, '--rx': 275, '--ry': 1430 }} onInput={(ev) => aoMexer(Number(ev.currentTarget.value))} onPointerDown={(ev) => ev.stopPropagation()} />
          <span className="som-trilho" style={{ '--x': 109, '--y': 793, '--rx': 275, '--ry': 1430 }} aria-hidden />
        </div>
      </div>
      {tela}
    </div>
  )
}

/* ───────────── Parede: dez sites que se juntam num ponto (gallery.h) ───────────── */

const PAGINAS = [
  ['aura', 'Aura, fones de ouvido'], ['soda', 'Soda, refrigerante'], ['ocean', 'Ocean, aquário'], ['forma', 'Forma, móveis'], ['cafe', 'Café Calma, cafeteria'],
  ['elan', 'Élan, cosméticos'], ['nomade', 'Nômade, viagens'], ['solar', 'Solar, óculos'], ['arco', 'Arco, arquitetura'], ['pingo', 'Pingo, banco digital'],
]
// colunas e fileiras de cada janela, e a ordem em que o filme as empilha
const PAREDE = {
  paisagem: { px: [0, -1, 1, -1.53, -0.51, 0.51, 1.53, -1, 0, 1], py: [0, 0, 0, -1, -1, -1, -1, 1, 1, 1], pilha: [3, 6, 4, 5, 7, 8, 9, 1, 2, 0] },
  retrato: { px: [-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5], py: [0, 0, -1, -1, 1, 1, -2, -2, 2, 2], pilha: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] },
}

export function Parede({ reg, retrato, carregar }) {
  const [pecas, pega] = usePecas()
  const grade = retrato ? PAREDE.retrato : PAREDE.paisagem

  useEffect(() => {
    const { px, py } = grade
    reg('parede', ({ T, rel }) => {
      const d = pecas.current
      const a = e(T, 23.75, 1.4), b = e(T, 24.68, 1.72), dd = e(T, 25.92, 1.61)
      const escala = retrato ? 0.593 - 0.223 * a - 0.072 * b - 0.046 * dd : 1.087 - 0.564 * a - 0.148 * b - 0.069 * dd
      const deriva = (retrato ? 60 : 248) * (b - dd)
      const [cx, cy] = retrato ? [540, 930] : [960, 540]
      d.raiz.style.setProperty('--k', a)
      for (let j = 0; j < 10; j++) {
        const entra = j === 0 ? 1 : retrato ? fast(T, 23.84 + 0.07 * Math.abs(py[j]) + 0.081 * rand01(j + 481), 1.08) : fast(T, 23.96 + 0.14 * rand01(j + 481), 1.59)
        const junta = e(T, 27.35 + 0.37 * rand01(j), 1.09), some = e(T, 28.13 + 0.15 * rand01(j), 0.62)
        const cima = !retrato && py[j] < 0 ? 1 : 0
        const z = escala * (1 - 0.235 * dd * cima) * entra * (1 - 0.14 * junta) * (1 - some)
        const x0 = retrato ? (px[j] + 0.5 * (1 - a)) * 1932 * escala + deriva + py[j] * 76 * (a - dd) : px[j] * 1932 * escala * (1 - 0.23 * dd * cima) + deriva + py[j] * 120 * (1 - dd)
        const y0 = py[j] * (retrato ? 1130 : 1124) * escala + 64 * (b - dd) + (retrato ? 11 : 15) * Math.sin(rel * 2 + j) * a
        const x = cx + x0 * (1 - junta) + (retrato ? 102 : 163) * junta * Math.sin(j * 3.33) * (1 - some)
        const y = cy + y0 * (1 - junta) + (j % 2 === 0 ? 1 : -1) * 437 * (1 - entra)
        const rola = (0.022 * px[j] * Math.sin(rel * 2 + j) + 0.07 * (a - dd) + junta * 0.23 * Math.sin(j * 3)) * a
        const guina = (-0.14 * px[j] - 0.25 * (a - dd) + 0.08 * Math.cos(rel + j)) * a
        const el = d[j]
        el.style.visibility = z > 0.005 ? 'inherit' : 'hidden'
        // plane() em base.h: perspectiva própria de cada janela, foco 2190
        mover(el, x, y, `perspective(calc(2190 * var(--u))) rotateZ(${rola}rad) rotateY(${-guina}rad) rotateX(${0.1 * (b - dd)}rad) scale(${Math.max(0.001, z)})`)
      }
      const q = span(T, 28.42, 29.04, 0.26)
      d.ponto.style.scale = q
      d.anel.style.scale = (16 + 138 * e(T, 28.51, 0.54)) / 109
      d.anel.style.opacity = q > 0.1 ? 0.21 * q : 0
    })
  }, [reg, pecas, grade, retrato])

  return (
    <div ref={pega('raiz')} data-cena="parede" className="camada" style={{ '--k': 0 }}>
      <div className="quadro">
        {PAGINAS.map(([nome, alt], j) => (
          <figure key={nome} ref={pega(j)} className="janela" style={{ zIndex: grade.pilha.indexOf(j) }}>
            <div>
              {['#ff887a', '#ffcd6b', '#68c878'].map((cor, i) => <span key={cor} className="f rounded-full" style={{ '--x': 37 + 29 * i, '--y': 24, width: un(16), height: un(16), background: cor, opacity: 'var(--k)' }} />)}
              {carregar && <img src={`/images/sites/${nome}.jpg`} alt={`Conceito de site: ${alt}`} width="1280" height="720" decoding="async" draggable="false" />}
            </div>
          </figure>
        ))}
        <span ref={pega('ponto')} className="f rounded-full" style={{ '--x': 936, '--y': 516, '--rx': 516, '--ry': 906, width: un(48), height: un(48), background: AZUL, scale: 0 }} aria-hidden />
        <span ref={pega('anel')} className="anel" style={{ left: un(retrato ? 540 : 960), top: un(retrato ? 930 : 540), borderWidth: un(3) }} aria-hidden />
      </div>
    </div>
  )
}

/* ───────────── Final: "Agora, imagine o seu." → EMT → o convite (endTitle() em bookends.h) ───────────── */

const CONFETE = ['#455aff', '#fda46e', '#19b0a6', '#9565e8', '#f58eab']

export function Final({ reg }) {
  const [pecas, pega] = usePecas()

  useEffect(() => {
    reg('final', ({ T, rel, retrato }) => {
      const d = pecas.current
      const p = fast(T, 29.02, 0.62), q = spring(T, 29.54, 0.64), v = e(T, 30.98, 0.58), s = spring(T, 31.27, 0.83)
      const dd = e(T, 31.95, 0.56), f = fast(T, 32.36, 0.82), j = e(T, 33.22, 0.78)

      d.agora.style.visibility = T < 31.68 ? 'inherit' : 'hidden'
      mover(d.agora, 0, -63 * v, `scale(${0.91 + 0.104 * p + 0.18 * v})`)
      mover(d.imagine, 0, 78 * (1 - p))
      d.imagine.style.opacity = p * (1 - v)
      mover(d.oSeu, (retrato ? -24 : -381) * v, 0, `scale(${Math.max(0.001, q)})`)
      d.oSeu.style.opacity = 1 - v

      mover(d.emt, 0, (retrato ? -174 : -140) * dd, `scale(${Math.max(0.001, s)})`)
      d.emt.style.visibility = s > 0.001 ? 'inherit' : 'hidden'
      const cresce = span(T, 31.34, 32.14, 0.285), longe = fast(T, 31.32, 0.77)
      d.confete.style.visibility = cresce > 0.001 ? 'inherit' : 'hidden'
      if (cresce > 0.001) [...d.confete.children].forEach((c, i) => {
        const a = (TAU * i) / 14, raio = (272 + rand01(i + 67) * 343) * longe
        mover(c, raio * Math.cos(a) * (retrato ? 1 : 1.67), raio * Math.sin(a) * (retrato ? 1.24 : 1), `rotate(${a + 0.43 + rel}rad) scale(${cresce * (0.75 + 0.45 * rand01(i + 57))})`)
      })

      mover(d.frase, 0, 55 * (1 - dd))
      d.frase.style.opacity = dd
      mover(d.convite, 0, 72 * (1 - f), `scale(${0.88 + 0.12 * f + 0.04 * j})`)
      d.convite.style.opacity = f
      d.convite.style.visibility = f > 0 ? 'inherit' : 'hidden'
      d.endereco.style.opacity = fast(T, 32.76, 0.55)
    })
  }, [reg, pecas])

  return (
    <div data-cena="final" className="camada">
      <div className="quadro">
        <Ancora ref={pega('agora')} x={960} y={519} r={[522, 887]} aria-hidden>
          <F ref={pega('imagine')} x={-624} y={-94} r={[0, -180, 116]} s={144} p={500} k={-0.055} cor={TINTA} className="r-centro">Agora, imagine</F>
          <Ancora ref={pega('oSeu')} x={380} y={0} r={[0, 82]}>
            <F x={0} y={-80} r={[0, -80, 207]} s={184} de="head" fonte="i" al={0.5} k={-0.043} cor={AZUL}>o seu.</F>
          </Ancora>
        </Ancora>

        <Ancora ref={pega('emt')} x={960} y={513} r={[518, 930]} aria-hidden>
          <F x={-21} y={-167} s={251} al={0.5} p={800} k={-0.005} cor={TINTA} style={{ transform: 'scaleX(0.91)' }}>EMT</F>
          <span className="f rounded-full" style={{ '--x': 221, '--y': 37, '--rx': 221, '--ry': 37, width: un(52), height: un(52), background: AZUL }} />
        </Ancora>
        <Ancora ref={pega('confete')} x={960} y={540} r={[520, 922]} aria-hidden>
          {Array.from({ length: 14 }, (_, i) => {
            const cor = CONFETE[i % 5]
            if (i % 3 === 0) return <span key={i} className="absolute rounded-full" style={{ width: un(34), height: un(34), margin: un(-17), border: `${un(8)} solid ${cor}` }} />
            if (i % 3 === 1) return <span key={i} className="absolute" style={{ width: un(50), height: un(14), margin: `${un(-7)} ${un(-25)}`, borderRadius: un(7), background: cor }} />
            return <span key={i} className="absolute" style={{ width: un(37), height: un(37), margin: un(-18.5), background: `linear-gradient(${cor},${cor}) center / 100% ${un(7)} no-repeat, linear-gradient(${cor},${cor}) center / ${un(7)} 100% no-repeat` }} />
          })}
        </Ancora>

        <h2 className="sr-only">Agora, imagine o seu. EMT: nós criamos experiências digitais.</h2>
        <F ref={pega('frase')} x={960} y={525} r={[520, 928, 53]} s={60} al={0.5} k={-0.046} cor={TINTA} aria-hidden>Nós criamos experiências digitais.</F>
        <Ancora ref={pega('convite')} x={960} y={749} r={[520, 1154]}>
          <a href={getWhatsAppUrl(MENSAGEM)} target="_blank" rel="noopener noreferrer" className="absolute flex items-center justify-center rounded-full bg-[#385af6] font-medium text-white transition-colors duration-300 hover:bg-[#293fed]" style={{ left: un(-279), top: un(-64), width: un(558), height: un(128), gap: un(24), fontSize: un(42), letterSpacing: '-0.045em', boxShadow: `0 ${un(14)} ${un(45)} rgba(39,54,223,.22)` }}>
            Vamos criar o seu?
            <svg aria-hidden viewBox="-20 -20 40 40" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" style={{ width: un(40), height: un(40), rotate: '-45deg' }}><path d="M-19 0H19M3.4-15.6 19 0 3.4 15.6" /></svg>
          </a>
        </Ancora>
        <F ref={pega('endereco')} x={960} y={874} r={[520, 1289, 40]} s={35} al={0.5} p={450} cor={CINZA} aria-hidden>www.emt-info.com.br/sites</F>
      </div>
    </div>
  )
}

/* ───────────── Sem movimento ou sem WebGL: a mesma história, parada ───────────── */

export function Parado() {
  return (
    <section className="imagine px-5 pt-32 pb-24 sm:px-8 lg:px-14 lg:pt-44">
      <p className="text-xl font-medium">EMT Sites</p>
      <h1 className="titulo mt-4 text-[clamp(2.8rem,8vw,8rem)]">Já imaginou se o seu site fosse <em className="serifa font-normal text-[#385af6]">assim?</em></h1>
      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:mt-20 lg:gap-8">
        {PAGINAS.map(([nome, alt]) => (
          <li key={nome}><img src={`/images/sites/${nome}.jpg`} alt={`Conceito de site: ${alt}`} width="1280" height="720" loading="lazy" decoding="async" className="h-auto w-full rounded-2xl shadow-[0_30px_60px_-30px_rgba(56,73,121,0.45)]" /></li>
        ))}
      </ul>
      <h2 className="titulo mt-20 text-[clamp(2.4rem,6vw,6rem)]">Agora, imagine <em className="serifa font-normal text-[#385af6]">o seu.</em></h2>
      <p className="mt-5 text-xl">Nós criamos experiências digitais.</p>
      <a href={getWhatsAppUrl(MENSAGEM)} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-[56px] items-center rounded-full bg-[#385af6] px-8 text-lg font-medium text-white transition-colors hover:bg-[#293fed]">Vamos criar o seu? ↗</a>
    </section>
  )
}
