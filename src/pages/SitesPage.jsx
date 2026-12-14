import { useEffect } from 'react'
import Contato from '../components/Contato'
import Footer from '../components/Footer'
import Imagine from '../components/imagine/Imagine'
import { MENSAGEM } from '../components/imagine/Cenas'
import { Lista } from '../components/PaginaProduto'

const entrega = [
  ['Design próprio', 'Layout feito para a sua marca, não um modelo pronto com o logo trocado.'],
  ['Rápido no celular', 'Páginas leves, que abrem na hora mesmo no 4G, em qualquer tela.'],
  ['Motion design', 'Animação como a do topo desta página, no site ou em vídeo para as redes.'],
  ['Pronto para o Google', 'Estrutura, títulos e descrições pensados para a busca.'],
  ['Ligado ao seu atendimento', 'WhatsApp, formulários, automações e os sistemas da EMT.'],
  ['Domínio e publicação', 'Cuidamos do domínio, da hospedagem e de deixar tudo no ar.'],
]

const passos = [
  ['Entendemos', 'o seu negócio, o seu cliente e o que o site precisa resolver.'],
  ['Desenhamos', 'o layout e o conteúdo com você, antes de escrever código.'],
  ['Publicamos', 'com domínio, e-mail e tudo funcionando, e seguimos evoluindo.'],
]

export default function SitesPage() {
  useEffect(() => {
    document.title = 'EMT Sites | EMT Informática'
    return () => { document.title = 'EMT Informática | ERP, CRM e software para empresas' }
  }, [])

  return (
    <div className="bg-noite text-claro">
      <Imagine />

      <Lista titulo="O que vem em todo site." itens={entrega} />

      <section className="px-5 pt-28 sm:px-8 lg:px-14 lg:pt-44">
        <h2 className="titulo max-w-[18ch] text-[clamp(2.3rem,4.6vw,4.6rem)]">Do primeiro papo ao site no ar.</h2>
        <ol className="mt-12 lg:mt-16">
          {passos.map(([forte, resto]) => (
            <li key={forte} className="py-3 text-[clamp(1.6rem,3.3vw,3.1rem)] leading-tight font-medium tracking-[-0.025em] text-apagado lg:py-4">
              <span className="text-claro">{forte}</span> {resto}
            </li>
          ))}
        </ol>
      </section>

      <Contato titulo="Vamos colocar a sua empresa no ar?" mensagem={MENSAGEM} />
      <Footer />
    </div>
  )
}
