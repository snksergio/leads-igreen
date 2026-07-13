export type StatusLead = "novo" | "em_conversa" | "retorno" | "fechado" | "negativa"

export type MotivoNegativa =
  | "ja_tem_concorrente"
  | "desconfianca"
  | "conta_baixa"
  | "imovel_alugado"
  | "decide_com_outra_pessoa"
  | "sem_interesse"
// chips provisórios — serão validados em entrevistas

export type Concorrente =
  | "Energia Livre"
  | "Comerc"
  | "Energia de Todos"
  | "Cemig Sim"
  | "Bulbe"
  | "Órigo"
  | "Evolua"
  | "Outra"
  | "Não sei"
// marcas reais da área CEMIG (dado ANEEL, Fase 1)

export type Origem = "porta" | "indicacao" | "evento" | "feirao"

export type TipoAcao = "visita" | "ligacao" | "whatsapp"

export interface ProximaAcao {
  tipo: TipoAcao
  data: string // ISO date
  nota?: string
}

export interface Evento {
  id: string
  data: string
  tipo: "abordagem" | "retorno_cumprido" | "mudanca_status" | "nota" | "voz" | "anexo"
  resultado?: "fechou" | "pediu_retorno" | "negativa"
  detalhe?: string
}

export interface Lead {
  id: string
  nome: string // apelido de rua: "Dona Cleuza", "Carlão da Oficina"
  bairro: string
  cidade: string
  uf: string
  endereco?: string
  telefone?: string
  feiraoId?: string // presente quando origem === 'feirao'
  lat: number
  lng: number // coords reais dentro do bairro em Uberlândia
  status: StatusLead
  origem: Origem
  motivoNegativa?: MotivoNegativa
  concorrente?: Concorrente
  vencimentoContrato?: string // 'YYYY-MM' — se presente + negativa → gera retorno win-back
  proximaAcao?: ProximaAcao
  winBack: boolean
  score: number // 0–100, calculado
  criadoEm: string
  eventos: Evento[]
}

export interface PontoRede {
  id: string
  lat: number
  lng: number
  diasAtras: number // abordagem da rede nos últimos 30 dias
}

export const STATUS_LABEL: Record<StatusLead, string> = {
  novo: "Novo",
  em_conversa: "Em conversa",
  retorno: "Retorno",
  fechado: "Fechado",
  negativa: "Negativa",
}

export const MOTIVO_LABEL: Record<MotivoNegativa, string> = {
  ja_tem_concorrente: "Já tem concorrente",
  desconfianca: "Desconfiança",
  conta_baixa: "Conta baixa",
  imovel_alugado: "Imóvel alugado",
  decide_com_outra_pessoa: "Decide com outra pessoa",
  sem_interesse: "Sem interesse",
}

export const CONCORRENTES: Concorrente[] = [
  "Energia Livre",
  "Comerc",
  "Energia de Todos",
  "Cemig Sim",
  "Bulbe",
  "Órigo",
  "Evolua",
  "Outra",
  "Não sei",
]

export const MOTIVOS: MotivoNegativa[] = [
  "ja_tem_concorrente",
  "desconfianca",
  "conta_baixa",
  "imovel_alugado",
  "decide_com_outra_pessoa",
  "sem_interesse",
]

export const ORIGEM_LABEL: Record<Origem, string> = {
  porta: "Porta a porta",
  indicacao: "Indicação",
  evento: "Evento",
  feirao: "Feirão",
}

export const TIPO_ACAO_LABEL: Record<TipoAcao, string> = {
  visita: "Visita",
  ligacao: "Ligação",
  whatsapp: "WhatsApp",
}

export const BAIRROS = ["Santa Mônica", "Tibery", "Planalto", "Umuarama", "Brasil", "Saraiva"] as const
export type Bairro = (typeof BAIRROS)[number]
