import { tocar } from '../utils/som'

// Faixa que passa sozinha para o lado. Ideia do Marquee do beui.dev (MIT), sem as dependências dele.
// A cópia da lista existe só para emendar o loop: fica fora do leitor de tela e do Tab.
function pular(li) {
  if (!li || li.classList.contains('pulando')) return
  li.classList.add('pulando')
  tocar('pop')
}

export default function Marquee({ itens, speed = 60, className = '' }) {
  const lista = (copia) => (
    <ul className="marquee-lista flex shrink-0 gap-x-10 pr-10" aria-hidden={copia || undefined} inert={copia || undefined}>
      {itens.map((i) => <li key={i} className="whitespace-nowrap">{i}</li>)}
    </ul>
  )
  return (
    <div
      className={`marquee overflow-hidden py-4 [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] ${className}`}
      onPointerOver={(e) => e.pointerType === 'mouse' && pular(e.target.closest('li'))}
      // o dedo deslizando não gera "over" em cada nome: procura o nome embaixo do dedo
      onTouchStart={(e) => pular(e.target.closest('li'))}
      onTouchMove={(e) => { const t = e.touches[0]; pular(document.elementFromPoint(t.clientX, t.clientY)?.closest('.marquee li')) }}
      onAnimationEnd={(e) => e.target.classList.remove('pulando')}
    >
      <div className="marquee-trilho flex w-max" style={{ animationDuration: `${speed}s` }}>
        {lista(false)}
        {lista(true)}
      </div>
    </div>
  )
}
