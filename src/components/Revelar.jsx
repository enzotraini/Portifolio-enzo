// Texto que sobe palavra por palavra, com um leve desfoque. Ideia do Text Reveal do beui.dev (MIT), em CSS puro.
// children: texto, [texto, classe] para um trecho com estilo, ou um elemento (ex.: <br />) que passa como está.
export default function Revelar({ children, atraso = 0.15, passo = 0.09 }) {
  let n = 0
  const palavras = (texto, classe = '') => texto.split(/(\s+)/).map((p, k) => (
    p.trim()
      ? <span key={`${n}-${k}`} className={`revelar ${classe}`} style={{ animationDelay: `${atraso + n++ * passo}s` }}>{p}</span>
      : p
  ))
  return [children].flat().map((c) => {
    if (typeof c === 'string') return palavras(c)
    if (Array.isArray(c)) return palavras(c[0], c[1])
    return c
  })
}
