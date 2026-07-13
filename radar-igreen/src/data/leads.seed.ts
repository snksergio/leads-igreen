// Seed realista — 48 leads em Uberlândia/MG + pontos anônimos da rede.
// Datas geradas em relação a "hoje" para a demo ficar sempre coerente.

import { addDays, format } from "date-fns"
import type { Bairro, Evento, Lead, Origem, PontoRede, StatusLead } from "./types"

const dia = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd")
const mes = (offsetDias: number) => format(addDays(new Date(), offsetDias), "yyyy-MM")

// Centros aproximados dos bairros (centro da cidade ~ -18.9186, -48.2772)
const CENTRO_BAIRRO: Record<Bairro, [number, number]> = {
  "Santa Mônica": [-18.939, -48.241],
  Tibery: [-18.906, -48.244],
  Planalto: [-18.902, -48.317],
  Umuarama: [-18.889, -48.256],
  Brasil: [-18.902, -48.283],
  Saraiva: [-18.935, -48.266],
}

function coords(bairro: Bairro, i: number): [number, number] {
  const [lat, lng] = CENTRO_BAIRRO[bairro]
  const j1 = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1
  const j2 = ((Math.sin(i * 78.233) * 12543.2634) % 1 + 1) % 1
  return [lat + (j1 - 0.5) * 0.011, lng + (j2 - 0.5) * 0.013]
}

let seq = 0
function ev(diasAtras: number, tipo: Evento["tipo"], resultado?: Evento["resultado"], detalhe?: string): Evento {
  seq++
  return { id: `ev-${seq}`, data: dia(-diasAtras), tipo, resultado, detalhe }
}

interface MkOpts {
  nome: string
  bairro: Bairro
  status: StatusLead
  origem?: Origem
  feiraoId?: string
  criadoDiasAtras: number
  endereco?: string
  telefone?: string
  motivoNegativa?: Lead["motivoNegativa"]
  concorrente?: Lead["concorrente"]
  vencimentoContrato?: string
  proximaAcao?: Lead["proximaAcao"]
  winBack?: boolean
  eventos?: Evento[]
}

let idx = 0
function mk(o: MkOpts): Lead {
  idx++
  const [lat, lng] = coords(o.bairro, idx)
  return {
    id: `lead-${String(idx).padStart(2, "0")}`,
    nome: o.nome,
    bairro: o.bairro,
    cidade: "Uberlândia",
    uf: "MG",
    endereco: o.endereco,
    telefone: o.telefone,
    feiraoId: o.feiraoId,
    lat,
    lng,
    status: o.status,
    origem: o.origem ?? "porta",
    motivoNegativa: o.motivoNegativa,
    concorrente: o.concorrente,
    vencimentoContrato: o.vencimentoContrato,
    proximaAcao: o.proximaAcao,
    winBack: o.winBack ?? false,
    score: 0, // calculado no load (src/ai)
    criadoEm: dia(-o.criadoDiasAtras),
    eventos: o.eventos ?? [ev(o.criadoDiasAtras, "abordagem")],
  }
}

export function gerarSeed(): Lead[] {
  seq = 0
  idx = 0
  return [
    // ------------------------------- NOVO (8) -------------------------------
    mk({ nome: "Dona Cleuza", bairro: "Santa Mônica", status: "novo", origem: "feirao", feiraoId: "f1", criadoDiasAtras: 1, telefone: "34 99911-0101", eventos: [ev(1, "abordagem", undefined, "Cadastro feito na tenda do feirão — quer visita em casa")] }),
    mk({ nome: "Carlão da Oficina", bairro: "Tibery", status: "novo", criadoDiasAtras: 2, endereco: "Av. dos Mecânicos, 120", proximaAcao: { tipo: "visita", data: dia(1), nota: "Voltar com a conta da oficina" } }),
    mk({ nome: "Marcinho", bairro: "Brasil", status: "novo", origem: "feirao", feiraoId: "f3", criadoDiasAtras: 0, eventos: [ev(0, "abordagem", undefined, "Veio do feirão da Av. JK — pediu simulação")] }),
    mk({ nome: "Dona Marli", bairro: "Saraiva", status: "novo", criadoDiasAtras: 3, telefone: "34 99933-0404", proximaAcao: { tipo: "ligacao", data: dia(2) } }),
    mk({ nome: "Seu Geraldo", bairro: "Planalto", status: "novo", criadoDiasAtras: 9, eventos: [ev(9, "abordagem")] }), // esfriando: sem ação, 9 dias
    mk({ nome: "Fabiana do Salão", bairro: "Umuarama", status: "novo", origem: "indicacao", criadoDiasAtras: 1, telefone: "34 99955-0606" }),
    mk({ nome: "Pastor Élcio", bairro: "Santa Mônica", status: "novo", origem: "evento", criadoDiasAtras: 4, proximaAcao: { tipo: "visita", data: dia(3), nota: "Depois do culto de quarta" } }),
    mk({ nome: "Tia Nilda", bairro: "Tibery", status: "novo", criadoDiasAtras: 12, eventos: [ev(12, "abordagem")] }), // esfriando

    // --------------------------- EM CONVERSA (10) ---------------------------
    mk({ nome: "Seu Antônio", bairro: "Santa Mônica", status: "em_conversa", criadoDiasAtras: 6, telefone: "34 99811-1010", proximaAcao: { tipo: "whatsapp", data: dia(1), nota: "Mandar simulação de desconto" }, eventos: [ev(6, "abordagem"), ev(2, "nota", undefined, "Pediu simulação com a conta de R$ 420")] }),
    mk({ nome: "Rosângela da Lotérica", bairro: "Brasil", status: "em_conversa", criadoDiasAtras: 10, proximaAcao: { tipo: "visita", data: dia(2) }, eventos: [ev(10, "abordagem"), ev(4, "retorno_cumprido", "pediu_retorno", "Quer ver contrato com calma")] }),
    mk({ nome: "Dr. Wilson", bairro: "Umuarama", status: "em_conversa", criadoDiasAtras: 8, telefone: "34 99822-1212", eventos: [ev(8, "abordagem"), ev(8, "nota", undefined, "Consultório: conta alta, decide com sócio")] }), // sem ação, 8d → esfriando
    mk({ nome: "Dona Ivone", bairro: "Saraiva", status: "em_conversa", criadoDiasAtras: 5, proximaAcao: { tipo: "visita", data: dia(0), nota: "Levar folheto da compensação" }, eventos: [ev(5, "abordagem"), ev(3, "voz", undefined, "Interessada, mas quer conversar com o filho")] }),
    mk({ nome: "Juninho do Açougue", bairro: "Tibery", status: "em_conversa", criadoDiasAtras: 15, eventos: [ev(15, "abordagem"), ev(9, "retorno_cumprido", "pediu_retorno")] }), // esfriando
    mk({ nome: "Dona Terezinha", bairro: "Planalto", status: "em_conversa", origem: "feirao", feiraoId: "f2", criadoDiasAtras: 4, telefone: "34 99844-1414", proximaAcao: { tipo: "ligacao", data: dia(1) }, eventos: [ev(4, "abordagem", undefined, "Cadastro no feirão do Planalto"), ev(1, "nota", undefined, "Ligou perguntando do desconto — bom sinal")] }),
    mk({ nome: "Betão da Borracharia", bairro: "Brasil", status: "em_conversa", criadoDiasAtras: 7, proximaAcao: { tipo: "visita", data: dia(4) }, eventos: [ev(7, "abordagem"), ev(5, "nota", undefined, "Conta comercial R$ 610")] }),
    mk({ nome: "Professora Lúcia", bairro: "Santa Mônica", status: "em_conversa", origem: "indicacao", criadoDiasAtras: 3, telefone: "34 99866-1616", proximaAcao: { tipo: "whatsapp", data: dia(2), nota: "Enviar depoimento da Dona Marli" }, eventos: [ev(3, "abordagem")] }),
    mk({ nome: "Seu Osvaldo", bairro: "Umuarama", status: "em_conversa", criadoDiasAtras: 11, eventos: [ev(11, "abordagem"), ev(8, "retorno_cumprido", "pediu_retorno", "Ficou de pensar")] }), // esfriando
    mk({ nome: "Kelly da Farmácia", bairro: "Saraiva", status: "em_conversa", criadoDiasAtras: 6, telefone: "34 99888-1818", proximaAcao: { tipo: "visita", data: dia(3), nota: "Falar com o gerente junto" }, eventos: [ev(6, "abordagem"), ev(2, "nota")] }),

    // ----------------------------- RETORNO (14) -----------------------------
    // 3 hoje (1 deles de manhã + 2 à tarde), 1 atrasado, 2 win-back
    mk({ nome: "Dona Geralda", bairro: "Santa Mônica", status: "retorno", criadoDiasAtras: 9, telefone: "34 99711-2020", proximaAcao: { tipo: "visita", data: dia(0), nota: "Combinado às 14h — decide hoje" }, eventos: [ev(9, "abordagem"), ev(6, "retorno_cumprido", "pediu_retorno", "Queria mostrar a conta pro marido")] }),
    mk({ nome: "Zé da Padaria", bairro: "Tibery", status: "retorno", origem: "feirao", feiraoId: "f4", criadoDiasAtras: 12, proximaAcao: { tipo: "visita", data: dia(0), nota: "Passar antes do almoço" }, eventos: [ev(12, "abordagem", undefined, "Cadastro no feirão do Tibery"), ev(5, "retorno_cumprido", "pediu_retorno")] }),
    mk({ nome: "Dona Aparecida", bairro: "Brasil", status: "retorno", criadoDiasAtras: 7, telefone: "34 99722-2121", proximaAcao: { tipo: "ligacao", data: dia(0) }, eventos: [ev(7, "abordagem"), ev(3, "voz", "pediu_retorno", "Pediu ligação hoje pra confirmar")] }),
    mk({ nome: "Seu Joaquim", bairro: "Planalto", status: "retorno", criadoDiasAtras: 14, proximaAcao: { tipo: "visita", data: dia(-2), nota: "Ficou de assinar — não fui" }, eventos: [ev(14, "abordagem"), ev(6, "retorno_cumprido", "pediu_retorno")] }), // ATRASADO
    mk({ nome: "Dona Neusa", bairro: "Umuarama", status: "retorno", criadoDiasAtras: 40, winBack: true, motivoNegativa: "ja_tem_concorrente", concorrente: "Bulbe", vencimentoContrato: mes(70), proximaAcao: { tipo: "visita", data: dia(10), nota: "Win-back: contrato Bulbe vencendo" }, eventos: [ev(40, "abordagem", "negativa", "Tinha Bulbe"), ev(40, "mudanca_status", undefined, "Vencimento anotado → retorno automático")] }),
    mk({ nome: "Sandro do Mercadinho", bairro: "Saraiva", status: "retorno", criadoDiasAtras: 55, winBack: true, motivoNegativa: "ja_tem_concorrente", concorrente: "Cemig Sim", vencimentoContrato: mes(85), telefone: "34 99744-2323", proximaAcao: { tipo: "visita", data: dia(25), nota: "Win-back: Cemig Sim vence em breve" }, eventos: [ev(55, "abordagem", "negativa", "Contrato Cemig Sim"), ev(55, "mudanca_status", undefined, "Win-back agendado")] }),
    mk({ nome: "Dona Zilda", bairro: "Santa Mônica", status: "retorno", criadoDiasAtras: 5, proximaAcao: { tipo: "visita", data: dia(1), nota: "Amanhã cedo, antes das 9h" }, eventos: [ev(5, "abordagem"), ev(2, "retorno_cumprido", "pediu_retorno")] }),
    mk({ nome: "Irmão Valdir", bairro: "Tibery", status: "retorno", origem: "indicacao", criadoDiasAtras: 8, telefone: "34 99766-2525", proximaAcao: { tipo: "whatsapp", data: dia(1) }, eventos: [ev(8, "abordagem"), ev(4, "nota", undefined, "Indicado pelo Pastor Élcio")] }),
    mk({ nome: "Dona Francisca", bairro: "Brasil", status: "retorno", criadoDiasAtras: 6, proximaAcao: { tipo: "visita", data: dia(2), nota: "Quarta depois das 15h" }, eventos: [ev(6, "abordagem"), ev(3, "retorno_cumprido", "pediu_retorno")] }),
    mk({ nome: "Seu Benedito", bairro: "Planalto", status: "retorno", criadoDiasAtras: 10, telefone: "34 99788-2727", proximaAcao: { tipo: "visita", data: dia(3) }, eventos: [ev(10, "abordagem"), ev(5, "retorno_cumprido", "pediu_retorno", "Esperando aposentadoria cair")] }),
    mk({ nome: "Cida da Quitanda", bairro: "Saraiva", status: "retorno", criadoDiasAtras: 4, proximaAcao: { tipo: "visita", data: dia(4), nota: "Sábado de manhã, movimento menor" }, eventos: [ev(4, "abordagem")] }),
    mk({ nome: "Seu Waldemar", bairro: "Umuarama", status: "retorno", criadoDiasAtras: 9, proximaAcao: { tipo: "ligacao", data: dia(5) }, eventos: [ev(9, "abordagem"), ev(6, "voz", "pediu_retorno")] }),
    mk({ nome: "Dona Ercília", bairro: "Santa Mônica", status: "retorno", criadoDiasAtras: 7, telefone: "34 99700-2929", proximaAcao: { tipo: "visita", data: dia(6) }, eventos: [ev(7, "abordagem"), ev(4, "retorno_cumprido", "pediu_retorno")] }),
    mk({ nome: "Nego da Banca", bairro: "Tibery", status: "retorno", criadoDiasAtras: 13, proximaAcao: { tipo: "visita", data: dia(7), nota: "Semana que vem, banca fecha segunda" }, eventos: [ev(13, "abordagem"), ev(8, "retorno_cumprido", "pediu_retorno")] }),

    // ----------------------------- FECHADO (6) ------------------------------
    mk({ nome: "Dona Marlene", bairro: "Santa Mônica", status: "fechado", origem: "feirao", feiraoId: "f1", criadoDiasAtras: 20, telefone: "34 99611-3030", eventos: [ev(20, "abordagem", undefined, "Cadastro no feirão Santa Mônica"), ev(15, "retorno_cumprido", "fechou", "Assinou com conta de R$ 350")] }),
    mk({ nome: "Seu Divino", bairro: "Brasil", status: "fechado", criadoDiasAtras: 25, eventos: [ev(25, "abordagem"), ev(18, "retorno_cumprido", "fechou")] }),
    mk({ nome: "Tuca do Bar", bairro: "Tibery", status: "fechado", criadoDiasAtras: 30, telefone: "34 99622-3232", eventos: [ev(30, "abordagem"), ev(22, "retorno_cumprido", "fechou", "Conta comercial R$ 540")] }),
    mk({ nome: "Dona Raimunda", bairro: "Planalto", status: "fechado", origem: "indicacao", criadoDiasAtras: 16, eventos: [ev(16, "abordagem"), ev(10, "retorno_cumprido", "fechou")] }),
    mk({ nome: "Gilmar Eletricista", bairro: "Umuarama", status: "fechado", criadoDiasAtras: 35, telefone: "34 99644-3434", eventos: [ev(35, "abordagem"), ev(28, "retorno_cumprido", "fechou", "Virou indicador do bairro")] }),
    mk({ nome: "Dona Auxiliadora", bairro: "Saraiva", status: "fechado", criadoDiasAtras: 12, eventos: [ev(12, "abordagem", "fechou", "Fechou na primeira visita")] }),

    // ----------------------------- NEGATIVA (10) ----------------------------
    // 5 com concorrente, 3 delas com vencimento anotado
    mk({ nome: "Seu Norberto", bairro: "Santa Mônica", status: "negativa", criadoDiasAtras: 8, motivoNegativa: "ja_tem_concorrente", concorrente: "Energia Livre", vencimentoContrato: mes(160), eventos: [ev(8, "abordagem", "negativa", "Contrato Energia Livre até o fim do ano")] }),
    mk({ nome: "Dona Sebastiana", bairro: "Tibery", status: "negativa", criadoDiasAtras: 15, motivoNegativa: "ja_tem_concorrente", concorrente: "Órigo", vencimentoContrato: mes(220), eventos: [ev(15, "abordagem", "negativa")] }),
    mk({ nome: "Chico do Gás", bairro: "Brasil", status: "negativa", criadoDiasAtras: 10, motivoNegativa: "ja_tem_concorrente", concorrente: "Evolua", vencimentoContrato: mes(300), eventos: [ev(10, "abordagem", "negativa", "Assinou Evolua mês passado")] }),
    mk({ nome: "Dona Benta", bairro: "Planalto", status: "negativa", criadoDiasAtras: 18, motivoNegativa: "ja_tem_concorrente", concorrente: "Comerc", eventos: [ev(18, "abordagem", "negativa", "Não soube dizer o vencimento")] }),
    mk({ nome: "Seu Expedito", bairro: "Umuarama", status: "negativa", criadoDiasAtras: 22, motivoNegativa: "ja_tem_concorrente", concorrente: "Não sei", eventos: [ev(22, "abordagem", "negativa", "Tem desconto na conta mas não sabe de quem")] }),
    mk({ nome: "Dona Conceição", bairro: "Saraiva", status: "negativa", criadoDiasAtras: 9, motivoNegativa: "desconfianca", eventos: [ev(9, "abordagem", "negativa", "Achou que era golpe — deixei folheto")] }),
    mk({ nome: "Seu Lázaro", bairro: "Santa Mônica", status: "negativa", criadoDiasAtras: 14, motivoNegativa: "conta_baixa", eventos: [ev(14, "abordagem", "negativa", "Mora sozinho, conta de R$ 90")] }),
    mk({ nome: "Vera do Brechó", bairro: "Tibery", status: "negativa", origem: "feirao", feiraoId: "f4", criadoDiasAtras: 11, motivoNegativa: "imovel_alugado", eventos: [ev(11, "abordagem", "negativa", "Cadastrou no feirão, mas o imóvel é alugado — dona decide")] }),
    mk({ nome: "Seu Ataíde", bairro: "Brasil", status: "negativa", criadoDiasAtras: 20, motivoNegativa: "decide_com_outra_pessoa", eventos: [ev(20, "abordagem", "negativa", "Filha cuida das contas, mora em SP")] }),
    mk({ nome: "Dona Lourdes", bairro: "Planalto", status: "negativa", criadoDiasAtras: 25, motivoNegativa: "sem_interesse", eventos: [ev(25, "abordagem", "negativa")] }),
  ]
}

// ~15 pontos anônimos "já abordado pela rede" (últimos 30 dias) — anti-colisão
export function gerarPontosRede(): PontoRede[] {
  const bairros: Bairro[] = ["Santa Mônica", "Tibery", "Planalto", "Umuarama", "Brasil", "Saraiva"]
  return Array.from({ length: 15 }, (_, i) => {
    const bairro = bairros[i % bairros.length]
    const [lat, lng] = coords(bairro, 100 + i * 7)
    return { id: `rede-${i + 1}`, lat, lng, diasAtras: (i * 5) % 29 }
  })
}

export const SEED_VERSION = 4
