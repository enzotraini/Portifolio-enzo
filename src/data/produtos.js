import { EMT_CRM_URL, EMT_SYSTEM_URL, STEELFLOW_URL } from '../utils/links'

export const produtos = [
  {
    id: 'erp',
    nome: 'EMT ERP',
    texto: 'Financeiro, faturamento, NF-e, clientes e vendas numa plataforma web, com os dados da operação em tempo real.',
    itens: ['Atendimento, cotação e pedido', 'Liberação de preço', 'NF-e e contas a receber', 'Estoque por corrida, no kardex'],
    pagina: '/sistema-gestao',
    acesso: EMT_SYSTEM_URL,
    whatsapp: 'Olá! Tenho interesse no EMT ERP e gostaria de uma demonstração.',
    tela: '/images/sistemas/tela-erp.webp',
  },
  {
    id: 'crm',
    nome: 'EMT CRM',
    texto: 'Recebe a cotação do ERP e organiza o follow-up até o contato com o cliente. A Maya acompanha cada passo.',
    itens: ['Cotações que chegam do ERP', 'Negociações por etapa', 'Tarefas e follow-up do dia', 'Maya no acompanhamento'],
    pagina: '/crm',
    acesso: EMT_CRM_URL,
    whatsapp: 'Olá! Tenho interesse no EMT CRM e gostaria de uma demonstração.',
    tela: '/images/sistemas/tela-crm.webp',
  },
  {
    id: 'steelflow',
    nome: 'SteelFlow',
    texto: 'Do pedido no ERP à fila do operador na serra, com lote, retalho e conferência de peso até a liberação.',
    itens: ['Tarefas por operador e serra', 'Lote, retalho e sucata', 'Conferência na balança', 'Painel do gestor'],
    site: STEELFLOW_URL,
    whatsapp: 'Olá! Tenho interesse no SteelFlow e gostaria de uma demonstração.',
    tela: '/images/sistemas/tela-steelflow.webp',
  },
]

export const empresas = [
  'Food Light', 'Raio Comercial', 'Aços Iguatemi', 'BLACKCAR', 'Aços Buenos', 'Aço Fácil', 'Serrametal', 'Celwa',
  'Metalnisa', 'Brumafer', 'JP Fer', 'Distripar', 'Atlanmaq', 'Mecânica Hispania', 'GKG Brasil', 'Polisacos',
  'Palmaplastic', 'Bracim', 'Asteca Borrachas', 'Afonso Borrachas', 'Nunes Madeiras', 'Apoio Madeiras', 'Amarante Madeiras',
  'Molquior Cosméticos', 'MM Ortopédicos', 'Starpec', 'Leve Fruti', 'Veiga Alimentos',
]

// o que a EMT IA faz: usado na home e na página /ia
export const frentes = [
  ['Assistente virtual', 'Atende seus clientes no WhatsApp e no site a qualquer hora: tira dúvidas, consulta pedidos e passa para a equipe quando precisa de gente.'],
  ['Carteira digital', 'Saldo, cobranças e pagamentos via Pix num só lugar, com o cliente acompanhando tudo pelo celular e a baixa caindo direto no sistema.'],
  ['IA dentro do ERP e do CRM', 'A Maya acompanha cada negociação no EMT CRM, lembra o follow-up e aponta o que está parado. A operação ganha um par de olhos que não cansa.'],
  ['Automações inteligentes', 'Leitura de documentos e comprovantes, resumos de atendimento, alertas e relatórios que antes tomavam horas da equipe.'],
]


// Avaliações dos clientes. Rascunhos escritos pela EMT: cada pessoa precisa aprovar o texto antes.
// Só vai para o site publicado com aprovado: true; no `npm run dev` aparecem todas.
export const avaliacoes = [
  { nome: 'Danilo', empresa: 'Aços Iguatemi', nota: 5, aprovado: false, texto: 'Antes a cotação se perdia entre papel e planilha. Hoje ela sai do ERP, vira pedido e chega na serra sem ninguém redigitar nada.' },
  { nome: 'Marcelo', empresa: 'BLACKCAR', nota: 5, aprovado: false, texto: 'A cobrança ficou automática: o Pix cai e a baixa já aparece no sistema. Acabou a planilha de quem pagou e quem não pagou.' },
  { nome: 'João Lelles', empresa: 'Serrametal Aços Especiais', nota: 5, aprovado: false, texto: 'O pessoal da EMT entende de aço. A gente pede uma melhoria e em pouco tempo ela já está rodando na operação.' },
  { nome: 'Tarumã Júnior', empresa: '', nota: 5, aprovado: false, texto: 'É um sistema feito para a nossa operação, não um genérico adaptado. E quando precisamos, o atendimento é rápido e direto.' },
]
