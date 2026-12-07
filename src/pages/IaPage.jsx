import { useEffect } from 'react'
import Botao from '../components/Botao'
import Contato from '../components/Contato'
import Degrade from '../components/Degrade'
import Footer from '../components/Footer'
import { Lista } from '../components/PaginaProduto'
import Revelar from '../components/Revelar'
import { frentes } from '../data/produtos'
import { getWhatsAppUrl } from '../utils/whatsapp'

const roxo = { frio: [0.32, 0.2, 0.92], brilho: [0.86, 0.8, 1], quente: [0.12, 0.45, 0.95] }
const MENSAGEM = 'Olá! Quero saber como colocar inteligência artificial na minha empresa com a EMT IA.'

const passos = [
  ['Mapeamos', 'onde a IA economiza tempo de verdade na sua operação.'],
  ['Conectamos', 'aos seus dados e sistemas, ERP, CRM, WhatsApp e banco.'],
  ['Colocamos no ar', 'com a equipe treinada e acompanhamos os resultados.'],
]

export default function IaPage() {
  useEffect(() => {
    document.title = 'EMT IA | EMT Informática'
    return () => { document.title = 'EMT Informática | ERP, CRM e software para empresas' }
  }, [])

  return (
    <div className="bg-noite text-claro">
      <section className="relative px-5 pt-36 pb-10 sm:px-8 lg:px-14 lg:pt-52">
        <div className="absolute inset-x-0 top-0 h-[min(62rem,118svh)] [mask-image:linear-gradient(#000_45%,transparent)]">
          <Degrade {...roxo} />
          <div className="absolute inset-0 bg-[radial-gradient(75%_75%_at_22%_45%,rgba(6,10,18,0.6),transparent_75%)]" />
        </div>
        <div className="relative">
          <p className="text-xl font-medium">EMT IA</p>
          <h1 className="titulo mt-4 max-w-[17ch] text-[clamp(2.7rem,6.6vw,6.6rem)]"><Revelar>{['Inteligência artificial ', ['trabalhando na sua empresa.', 'text-ia']]}</Revelar></h1>
          <p className="mt-7 max-w-[36rem] text-lg leading-relaxed text-gelo lg:text-xl">A EMT integra IA aos sistemas que você já usa: assistente virtual que atende seus clientes, carteira digital, automações e uma IA que acompanha a operação junto com a sua equipe.</p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <Botao href={getWhatsAppUrl(MENSAGEM)}>Falar sobre IA no WhatsApp</Botao>
            <Botao href="#frentes" tipo="suave">Ver o que a IA faz</Botao>
          </div>
        </div>
      </section>

      <div id="frentes" className="scroll-mt-20">
        <Lista titulo="O que a EMT IA faz pela sua operação." itens={frentes} />
      </div>

      <section className="px-5 pt-28 sm:px-8 lg:px-14 lg:pt-44">
        <h2 className="titulo max-w-[18ch] text-[clamp(2.3rem,4.6vw,4.6rem)]">IA sob medida, ligada aos seus dados.</h2>
        <ol className="mt-12 lg:mt-16">
          {passos.map(([forte, resto]) => (
            <li key={forte} className="py-3 text-[clamp(1.6rem,3.3vw,3.1rem)] leading-tight font-medium tracking-[-0.025em] text-apagado lg:py-4">
              <span className="text-claro">{forte}</span> {resto}
            </li>
          ))}
        </ol>
      </section>

      <Contato titulo="Quer IA na sua operação?" mensagem={MENSAGEM} />
      <Footer />
    </div>
  )
}
