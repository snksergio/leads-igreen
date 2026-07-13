import {
  differenceInCalendarDays,
  formatDistanceToNowStrict,
  isBefore,
  isToday,
  parseISO,
  startOfDay,
} from "date-fns"
import { ptBR } from "date-fns/locale"
import type { Lead, StatusLead } from "@/data/types"
import { MOTIVO_LABEL } from "@/data/types"

export type Urgencia = "atrasada" | "hoje" | "proxima" | "sem"

export function urgenciaDoLead(lead: Lead): Urgencia {
  if (!lead.proximaAcao) return "sem"
  const data = parseISO(lead.proximaAcao.data)
  if (isToday(data)) return "hoje"
  if (isBefore(data, startOfDay(new Date()))) return "atrasada"
  return "proxima"
}

// Cores de urgência padronizadas em todo o sistema (padrão Pipedrive):
// atrasada = vermelho · hoje = verde · próxima = amarelo · sem ação = cinza
export const URGENCIA_LABEL: Record<Urgencia, string> = {
  atrasada: "Atrasada",
  hoje: "Hoje",
  proxima: "Agendada",
  sem: "Sem ação",
}

export const URGENCIA_DOT: Record<Urgencia, string> = {
  atrasada: "bg-red-500",
  hoje: "bg-green-500",
  proxima: "bg-yellow-500",
  sem: "bg-neutral-300",
}

export const URGENCIA_CHIP: Record<Urgencia, string> = {
  atrasada: "bg-red-50 text-red-700 border-red-200",
  hoje: "bg-green-50 text-green-700 border-green-200",
  proxima: "bg-yellow-50 text-yellow-800 border-yellow-200",
  sem: "bg-neutral-100 text-neutral-500 border-neutral-200",
}

export const STATUS_BADGE: Record<StatusLead, string> = {
  novo: "bg-sky-50 text-sky-700 border-sky-200",
  em_conversa: "bg-indigo-50 text-indigo-700 border-indigo-200",
  retorno: "bg-amber-50 text-amber-800 border-amber-200",
  fechado: "bg-emerald-50 text-emerald-700 border-emerald-200",
  negativa: "bg-neutral-100 text-neutral-600 border-neutral-200",
}

export const STATUS_PIN: Record<StatusLead, string> = {
  novo: "#0284c7",
  em_conversa: "#4f46e5",
  retorno: "#d97706",
  fechado: "#059669",
  negativa: "#737373",
}

export function ultimaAtividade(lead: Lead): Date {
  const datas = lead.eventos.map((e) => parseISO(e.data).getTime())
  datas.push(parseISO(lead.criadoEm).getTime())
  return new Date(Math.max(...datas))
}

export function ultimaAtividadeRelativa(lead: Lead): string {
  const d = ultimaAtividade(lead)
  if (isToday(d)) return "hoje"
  return "há " + formatDistanceToNowStrict(d, { locale: ptBR })
}

export function diasSemAtividade(lead: Lead): number {
  return differenceInCalendarDays(new Date(), ultimaAtividade(lead))
}

const STATUS_ATIVOS: StatusLead[] = ["novo", "em_conversa", "retorno"]

// Lead ativo sem próxima ação futura + 7 dias sem evento = esfriando (deal rotting)
export function isEsfriando(lead: Lead): boolean {
  if (!STATUS_ATIVOS.includes(lead.status)) return false
  const urg = urgenciaDoLead(lead)
  const temAcaoFutura = urg === "hoje" || urg === "proxima"
  if (temAcaoFutura) return false
  return diasSemAtividade(lead) >= 7
}

export function iniciais(nome: string): string {
  const partes = nome.replace(/^(Dona|Seu|Dr\.?|Dra\.?)\s+/i, "").split(/\s+/)
  const primeira = partes[0]?.[0] ?? "?"
  const segunda = partes.length > 1 ? partes[partes.length - 1][0] : ""
  return (primeira + segunda).toUpperCase()
}

export function contextoDoLead(lead: Lead): string {
  if (lead.motivoNegativa) {
    const motivo = MOTIVO_LABEL[lead.motivoNegativa]
    if (lead.concorrente) {
      const venc = lead.vencimentoContrato ? ` · vence ${formatMesAno(lead.vencimentoContrato)}` : ""
      return `${motivo} (${lead.concorrente})${venc}`
    }
    return motivo
  }
  if (lead.winBack) return "Win-back"
  return "—"
}

export function formatMesAno(yyyymm: string): string {
  const [ano, mes] = yyyymm.split("-")
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
  return `${meses[Number(mes) - 1]}/${ano.slice(2)}`
}

export function telefoneParaWhatsApp(telefone?: string): string {
  const digits = (telefone ?? "").replace(/\D/g, "")
  return `https://wa.me/55${digits || "34999990000"}`
}

// WhatsApp com mensagem pronta pelo contexto do lead (padrão Kommo, sem bot):
// zero digitação na rua — o texto certo para o momento certo.
export function urlWhatsAppContextual(lead: Lead): string {
  const base = telefoneParaWhatsApp(lead.telefone)
  const urg = urgenciaDoLead(lead)
  let msg: string

  if (lead.winBack && lead.vencimentoContrato) {
    msg = `Oi ${lead.nome}, aqui é o Marcos, da iGreen 😊 Seu contrato com a ${lead.concorrente ?? "geradora atual"} vence em ${formatMesAno(lead.vencimentoContrato)} — posso te mostrar quanto dá pra economizar migrando sem custo?`
  } else if (urg === "atrasada") {
    msg = `Oi ${lead.nome}! Fiquei de te procurar e acabei não conseguindo — ainda posso te mostrar a economia na conta de luz? Consigo passar aí hoje.`
  } else if (urg === "hoje" && lead.proximaAcao) {
    const tipo = lead.proximaAcao.tipo === "visita" ? "nossa visita" : lead.proximaAcao.tipo === "ligacao" ? "nossa ligação" : "nossa conversa"
    msg = `Oi ${lead.nome}, tudo bem? Confirmando ${tipo} de hoje${lead.proximaAcao.nota ? ` (${lead.proximaAcao.nota})` : ""}. Até já! 😊`
  } else if (lead.status === "fechado") {
    msg = `Oi ${lead.nome}! Passando pra saber se está tudo certo com a sua assinatura iGreen 🍃 Se conhecer alguém que também queira economizar na conta de luz, me indica!`
  } else if (lead.status === "novo") {
    msg = `Oi ${lead.nome}, aqui é o Marcos, licenciado iGreen 😊 Sobre a economia na conta de luz que comentei: te mando uma simulação rápida com a sua conta?`
  } else {
    msg = `Oi ${lead.nome}, tudo bem? Marcos da iGreen aqui — seguimos com aquela economia na sua conta de luz?`
  }

  return `${base}?text=${encodeURIComponent(msg)}`
}
