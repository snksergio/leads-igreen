// IA simulada — funções isoladas retornando Promises, prontas para trocar por API real.
// Latência fake de 400–900ms para comunicar processamento.

import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns"
import type { Concorrente, Lead, MotivoNegativa } from "@/data/types"
import { MOTIVO_LABEL } from "@/data/types"
import { diasSemAtividade, isEsfriando, urgenciaDoLead } from "@/lib/leads"

function latencia<T>(valor: T, reduceMotion = false): Promise<T> {
  const ms = reduceMotion ? 50 : 400 + Math.random() * 500
  return new Promise((resolve) => setTimeout(() => resolve(valor), ms))
}

// ---------------------------------------------------------------------------
// 1. Voz → estrutura: transcrição fake + extração de campos
// ---------------------------------------------------------------------------

export interface ExtracaoVoz {
  transcricao: string
  resultado: "fechou" | "pediu_retorno" | "negativa"
  motivoNegativa?: MotivoNegativa
  concorrente?: Concorrente
  vencimentoContrato?: string // YYYY-MM
  retornoData?: string // ISO date
  nota?: string
}

const AMOSTRAS_VOZ: ExtracaoVoz[] = [
  {
    transcricao: "Ela já tem Bulbe, o contrato vence em outubro do ano que vem.",
    resultado: "negativa",
    motivoNegativa: "ja_tem_concorrente",
    concorrente: "Bulbe",
    vencimentoContrato: format(addDays(new Date(), 450), "yyyy-MM"),
    nota: "Contrato Bulbe, vence out/27",
  },
  {
    transcricao: "Pediu pra voltar amanhã de tarde, o marido que decide.",
    resultado: "pediu_retorno",
    retornoData: format(addDays(new Date(), 1), "yyyy-MM-dd"),
    nota: "Voltar à tarde — marido decide",
  },
  {
    transcricao: "Fechou! Assinou agora, conta de 380 reais.",
    resultado: "fechou",
    nota: "Assinou na hora, conta ~R$380",
  },
  {
    transcricao: "Disse que a conta é baixa demais, não compensa pra ela.",
    resultado: "negativa",
    motivoNegativa: "conta_baixa",
    nota: "Conta baixa, não compensa",
  },
  {
    transcricao: "Tem Cemig Sim, acha que vence no começo do ano, não tem certeza.",
    resultado: "negativa",
    motivoNegativa: "ja_tem_concorrente",
    concorrente: "Cemig Sim",
    vencimentoContrato: format(addDays(new Date(), 200), "yyyy-MM"),
    nota: "Cemig Sim, vencimento incerto",
  },
]

let proximaAmostra = 0

export function transcreverVoz(reduceMotion = false): Promise<ExtracaoVoz> {
  const amostra = AMOSTRAS_VOZ[proximaAmostra % AMOSTRAS_VOZ.length]
  proximaAmostra++
  return latencia(amostra, reduceMotion)
}

// ---------------------------------------------------------------------------
// 2. Score de prioridade (0–100) — determinístico por trás da fachada de IA.
// retorno atrasado > retorno hoje > win-back vencendo < 90 dias > novo sem
// contato > demais; penaliza esfriando.
// ---------------------------------------------------------------------------

function hashId(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997
  return h
}

export function calcularScoreSync(lead: Lead): number {
  const urg = urgenciaDoLead(lead)
  let base: number

  if (lead.status === "fechado") base = 8
  else if (lead.status === "negativa") base = 4
  else if (lead.status === "retorno" && urg === "atrasada") base = 92
  else if (lead.status === "retorno" && urg === "hoje") base = 84
  else if (
    lead.winBack &&
    lead.vencimentoContrato &&
    differenceInCalendarDays(parseISO(lead.vencimentoContrato + "-01"), new Date()) < 90
  )
    base = 76
  else if (lead.status === "novo" && lead.eventos.length <= 1) base = 66
  else if (lead.status === "em_conversa") base = 52
  else if (lead.status === "retorno") base = 46
  else base = 40

  if (isEsfriando(lead)) base -= 14
  base -= Math.min(10, Math.floor(diasSemAtividade(lead) / 3))
  base += hashId(lead.id) % 7 // variação estável por lead

  return Math.max(0, Math.min(100, base))
}

export function calcularScore(lead: Lead, reduceMotion = false): Promise<number> {
  return latencia(calcularScoreSync(lead), reduceMotion)
}

// ---------------------------------------------------------------------------
// 3. Resumo do lead: 2 frases a partir dos eventos
// ---------------------------------------------------------------------------

export function resumirLead(lead: Lead, reduceMotion = false): Promise<string> {
  const abordagens = lead.eventos.filter((e) => e.tipo === "abordagem" || e.tipo === "retorno_cumprido").length
  const dias = diasSemAtividade(lead)
  const urg = urgenciaDoLead(lead)

  let frase1: string
  switch (lead.status) {
    case "novo":
      frase1 = `Lead novo em ${lead.bairro}, ainda sem abordagem registrada além do primeiro contato.`
      break
    case "em_conversa":
      frase1 = `Conversa em andamento em ${lead.bairro}, com ${abordagens} contato${abordagens === 1 ? "" : "s"} registrado${abordagens === 1 ? "" : "s"}.`
      break
    case "retorno":
      frase1 = lead.winBack
        ? `Win-back: cliente de ${lead.concorrente ?? "concorrente"} com contrato vencendo — retorno agendado para reabordagem.`
        : `Retorno combinado em ${lead.bairro}, após ${abordagens} contato${abordagens === 1 ? "" : "s"}.`
      break
    case "fechado":
      frase1 = `Cliente fechado em ${lead.bairro} — bom para pedir indicações na vizinhança.`
      break
    case "negativa":
      frase1 = lead.motivoNegativa
        ? `Negativa registrada: ${MOTIVO_LABEL[lead.motivoNegativa].toLowerCase()}${lead.concorrente ? ` (${lead.concorrente})` : ""}.`
        : "Negativa registrada sem motivo detalhado."
      break
  }

  let frase2: string
  if (urg === "atrasada") frase2 = "A próxima ação está atrasada — priorize hoje para não perder o combinado."
  else if (urg === "hoje") frase2 = "Há ação marcada para hoje: cumpra e registre o resultado em seguida."
  else if (isEsfriando(lead)) frase2 = `Sem atividade há ${dias} dias e sem próxima ação — agende um retorno para não esfriar de vez.`
  else if (lead.status === "negativa" && lead.vencimentoContrato)
    frase2 = "O vencimento do contrato foi anotado: o Radar vai sugerir o win-back na hora certa."
  else if (lead.status === "fechado") frase2 = "Nenhuma ação pendente; considere pedir 1–2 indicações."
  else frase2 = "Ritmo saudável: mantenha a próxima ação sempre agendada."

  return latencia(`${frase1} ${frase2}`, reduceMotion)
}

// ---------------------------------------------------------------------------
// 4. Pergunte ao Radar — linguagem natural sobre a carteira (mock por
// palavras-chave; a fachada é a mesma de uma API real)
// ---------------------------------------------------------------------------

export function perguntarRadar(pergunta: string, leads: Lead[], reduceMotion = false): Promise<string> {
  const q = pergunta.toLowerCase()
  const ativos = leads.filter((l) => ["novo", "em_conversa", "retorno"].includes(l.status))
  const hojeOuAtraso = ativos
    .filter((l) => ["hoje", "atrasada"].includes(urgenciaDoLead(l)))
    .sort((a, b) => b.score - a.score)
  const esfriando = leads.filter(isEsfriando).sort((a, b) => b.score - a.score)
  const winbacks = leads.filter((l) => l.winBack && l.status === "retorno")

  let resposta: string

  if (/(amanh|hoje|visit|agenda|compromiss|quem.*(vou|devo))/.test(q)) {
    resposta =
      hojeOuAtraso.length === 0
        ? "Dia limpo: nenhum compromisso pendente. Sugestão: abra porta nova ou reaqueça os leads esfriando."
        : `Você tem ${hojeOuAtraso.length} compromisso(s) para agora:\n` +
          hojeOuAtraso
            .slice(0, 3)
            .map((l) => `• ${l.nome} (${l.bairro}) — ${urgenciaDoLead(l) === "atrasada" ? "ATRASADO" : "hoje"}, score ${l.score}`)
            .join("\n") +
          "\nComece pelo atrasado de maior score e trace a rota no Meu dia."
  } else if (/win.?back|venc|concorrente|contrato/.test(q)) {
    resposta =
      winbacks.length === 0
        ? "Nenhum win-back agendado agora. Nas próximas negativas com concorrente, anote o vencimento — o Radar agenda o retorno sozinho."
        : `Você tem ${winbacks.length} win-back(s) na fila:\n` +
          winbacks
            .slice(0, 3)
            .map((l) => `• ${l.nome} — ${l.concorrente ?? "concorrente"}${l.vencimentoContrato ? `, vence ${l.vencimentoContrato}` : ""}`)
            .join("\n") +
          "\nChame no WhatsApp uns 60 dias antes do vencimento: é quando a troca é mais fácil."
  } else if (/esfri|parado|abandon|frio/.test(q)) {
    resposta =
      esfriando.length === 0
        ? "Nenhum lead esfriando — carteira saudável, todo ativo tem próxima ação."
        : `${esfriando.length} lead(s) esfriando (7+ dias sem ação):\n` +
          esfriando.slice(0, 3).map((l) => `• ${l.nome} (${l.bairro}) — score ${l.score}`).join("\n") +
          "\nUm retorno agendado resolve; use o bloco 'Para encaixar' no Meu dia."
  } else if (/bairro|regi|onde|melhor|área|area/.test(q)) {
    const porBairro = new Map<string, number>()
    for (const l of ativos) porBairro.set(l.bairro, (porBairro.get(l.bairro) ?? 0) + 1)
    const top = [...porBairro.entries()].sort((a, b) => b[1] - a[1])[0]
    resposta = top
      ? `${top[0]} concentra ${top[1]} leads ativos seus — melhor custo de deslocamento por visita. Para mercado aberto (não clientes), veja as áreas tracejadas na vista Mercado do mapa.`
      : "Sem leads ativos para comparar bairros. O mapa (vista Mercado) mostra onde há mais domicílios sem iGreen."
  } else if (/feir/.test(q)) {
    const deFeirao = leads.filter((l) => l.origem === "feirao")
    const fechados = deFeirao.filter((l) => l.status === "fechado").length
    resposta = `Você tem ${deFeirao.length} lead(s) vindos de feirão, ${fechados} já fechados. Conversão por origem completa na tela Resultados; próximos feirões aparecem no mapa (⛺).`
  } else {
    const fechadosMes = leads.filter((l) => l.status === "fechado").length
    resposta = `Resumo da carteira: ${ativos.length} leads ativos, ${hojeOuAtraso.length} compromissos para agora, ${esfriando.length} esfriando, ${winbacks.length} win-backs e ${fechadosMes} fechados. Pergunte por "hoje", "win-back", "esfriando", "bairro" ou "feirão" para detalhes.`
  }

  return latencia(resposta, reduceMotion)
}

// ---------------------------------------------------------------------------
// 5. Sugestão de área
// ---------------------------------------------------------------------------

export function sugerirArea(leads: Lead[], reduceMotion = false): Promise<string> {
  const porBairro = new Map<string, { retornos: number; total: number }>()
  for (const l of leads) {
    const b = porBairro.get(l.bairro) ?? { retornos: 0, total: 0 }
    b.total++
    if (l.status === "retorno") b.retornos++
    porBairro.set(l.bairro, b)
  }
  let melhor = "Santa Mônica"
  let taxa = 0
  for (const [bairro, { retornos, total }] of porBairro) {
    const t = total ? retornos / total : 0
    if (t > taxa) {
      taxa = t
      melhor = bairro
    }
  }
  return latencia(
    `${melhor}: alta taxa de retorno agendado — priorize as visitas de hoje por aqui.`,
    reduceMotion,
  )
}
