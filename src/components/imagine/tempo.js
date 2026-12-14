// As curvas e o relógio do motion EMT Imagine (base.h do filme).
// T é o tempo do filme em segundos: na página, quem anda com ele é a rolagem.
import { limite } from '../../utils/midia'

export const TAU = Math.PI * 2
// A abertura (toque, barra, digitação) toca sozinha até T0; daí em diante a rolagem leva até TFIM.
export const T0 = 2.3
export const TFIM = 34

// Quando cada cena está na tela [início, fim): as trocas se sobrepõem, como no filme.
export const CENAS = {
  abertura: [0, 4.5],
  soda: [3.66, 9.28],
  ocean: [8.47, 14.4],
  forma: [13.27, 19.35],
  aura: [18.73, 24.28],
  parede: [23.75, 29],
  final: [29, 99],
}

export const E = (a) => { a = limite(a); return a * a * a * (10 + a * (-15 + 6 * a)) }
export const e = (t, a, b = 0.6) => E((t - a) / b)
export const lin = (t, a, b) => limite((t - a) / b)
export const fast = (t, a, b = 0.52) => 1 - (1 - lin(t, a, b)) ** 4
export const span = (t, a, b, r = 0.4) => e(t, a, r) * (1 - e(t, b - r, r))
export const spring = (t, a, dur = 0.63) => { const k = lin(t, a, dur); return 1 - (1 - k) ** 3.4 * Math.cos(8 * k) }
export const mix = (a, b, k) => a + (b - a) * k
export const suave = (a) => { a = limite(a); return a * a * (3 - 2 * a) }

export function hash32(a) {
  a = (a ^ (a >>> 16)) >>> 0
  a = Math.imul(a, 0x7feb352d) >>> 0
  a = (a ^ (a >>> 15)) >>> 0
  a = Math.imul(a, 0x846ca68b) >>> 0
  return (a ^ (a >>> 16)) >>> 0
}
export const rand01 = (i) => hash32(i) / 4294967295

// mistura duas cores 0xRRGGBB
export function tint(a, b, v) {
  v = limite(v)
  let k = 0
  for (const j of [0, 8, 16]) k |= Math.round(mix((a >> j) & 255, (b >> j) & 255, v)) << j
  return k
}
export const hex = (k) => `#${k.toString(16).padStart(6, '0')}`
export const rgba = (k, a = 1) => `rgba(${(k >> 16) & 255},${(k >> 8) & 255},${k & 255},${a})`
