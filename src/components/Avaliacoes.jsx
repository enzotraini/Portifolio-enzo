import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send, Star } from 'lucide-react'
import { useState } from 'react'
import { avaliacoes } from '../data/produtos'
import { tocar } from '../utils/som'
import { getWhatsAppUrl } from '../utils/whatsapp'

// só as aprovadas pelo cliente vão para o site publicado
const lista = avaliacoes.filter((a) => import.meta.env.DEV || a.aprovado)
const iniciais = (nome) => nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

function Estrelas({ nota, size = 14 }) {
  return (
    <div className="flex gap-px text-[#f5a623]" role="img" aria-label={`Nota ${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= nota ? 'currentColor' : 'none'} strokeWidth={1.6} />)}
    </div>
  )
}

function Avatar({ nome }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d6d9e0] text-[0.8rem] font-semibold text-[#3a4252] ring-2 ring-white ring-offset-2 ring-offset-[#ececef]">
      {iniciais(nome)}
    </span>
  )
}

// um post de rede social, cinza claro: foto, nome, o texto e o coração
function Post({ a }) {
  const [curtiu, setCurtiu] = useState(false)
  return (
    <article className="post flex flex-col rounded-[28px] bg-[#ececef] p-5 text-[#16181d] shadow-[0_20px_50px_-30px_rgba(0,0,0,.8)]">
      <header className="flex items-center gap-3">
        <Avatar nome={a.nome} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.95rem] font-semibold">{a.nome}</p>
          {a.empresa && <p className="truncate text-[0.8rem] text-[#6b7280]">{a.empresa}</p>}
        </div>
        <MoreHorizontal size={20} className="text-[#9aa0aa]" aria-hidden />
      </header>
      <div className="mt-4 rounded-[20px] bg-white px-5 py-6">
        <Estrelas nota={a.nota} />
        <p className="mt-3 text-[1.08rem] leading-relaxed">{a.texto}</p>
      </div>
      <footer className="mt-3 flex items-center gap-1 text-[#16181d]">
        <button
          type="button"
          aria-pressed={curtiu}
          aria-label="Curtir avaliação"
          onClick={() => { setCurtiu(!curtiu); if (!curtiu) tocar('pop') }}
          className={`-ml-1 grid size-10 place-items-center rounded-full transition-colors hover:bg-black/5 ${curtiu ? 'text-[#ff3b5c]' : ''}`}
        >
          <Heart size={23} strokeWidth={1.8} fill={curtiu ? 'currentColor' : 'none'} className={curtiu ? 'curtiu' : ''} />
        </button>
        <MessageCircle size={22} strokeWidth={1.8} className="mx-2" aria-hidden />
        <Send size={21} strokeWidth={1.8} className="mx-1" aria-hidden />
        <Bookmark size={21} strokeWidth={1.8} className="ml-auto" aria-hidden />
      </footer>
    </article>
  )
}

/** O gancho: o visitante dá a nota e manda pelo WhatsApp. */
function Avaliar() {
  const [nota, setNota] = useState(0)
  const [ver, setVer] = useState(0)
  const [vez, setVez] = useState(false)
  // trocar o nome da animação a cada escolha faz a onda das estrelas tocar de novo
  const escolher = (n) => { setNota(n); setVez(!vez); tocar('pop') }
  const msg = nota ? `Olá! Sou cliente da EMT e dou nota ${nota} de 5. Minha avaliação: ` : 'Olá! Sou cliente da EMT e quero deixar minha avaliação: '
  return (
    <div className="post flex flex-col rounded-[28px] bg-[#ececef] p-5 text-[#16181d] shadow-[0_20px_50px_-30px_rgba(0,0,0,.8)]">
      <header className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-dashed border-[#b9bec8] text-lg text-[#6b7280]" aria-hidden>+</span>
        <div className="leading-tight">
          <p className="text-[0.95rem] font-semibold">Você</p>
          <p className="text-[0.8rem] text-[#6b7280]">nova avaliação</p>
        </div>
      </header>
      <div className="mt-4 flex flex-1 flex-col rounded-[20px] bg-white px-5 py-6">
        <p className="text-[1.08rem] leading-relaxed">Já é cliente? Conta pra gente como está sendo.</p>
        <div role="group" aria-label="Sua nota" className="mt-4 -ml-1 flex" onMouseLeave={() => setVer(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={nota === i}
              aria-label={`${i} de 5 estrelas`}
              onMouseEnter={() => setVer(i)}
              onClick={() => escolher(i)}
              className={`p-1 text-[#f5a623] ${i <= nota ? (vez ? 'acesa-a' : 'acesa-b') : ''}`}
              style={{ animationDelay: `${(i - 1) * 0.06}s` }}
            >
              <Star size={30} strokeWidth={1.5} fill={i <= (ver || nota) ? 'currentColor' : 'none'} className={!nota && i <= ver ? 'opacity-50' : ''} />
            </button>
          ))}
        </div>
      </div>
      <a href={getWhatsAppUrl(msg)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#16181d] px-5 font-medium text-white transition-colors hover:bg-black">
        Publicar avaliação
      </a>
    </div>
  )
}

export default function Avaliacoes() {
  return (
    <section id="avaliacoes" className="px-5 pt-32 sm:px-8 lg:px-14 lg:pt-52">
      <div className="grid items-end gap-8 lg:grid-cols-[1fr_26rem]">
        <h2 className="titulo text-[clamp(2.5rem,5vw,5rem)]">Quem usa,<br />conta.</h2>
        <p className="text-lg leading-relaxed text-nevoa">O que dizem as empresas que rodam a operação com os sistemas da EMT.</p>
      </div>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3">
        {lista.map((a, i) => <Post key={i} a={a} />)}
        <Avaliar />
      </div>
    </section>
  )
}
