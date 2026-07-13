// Dados de mercado (mock) para o Mapa v3 — visão global além da carteira:
// cobertura iGreen vs não clientes por região, ações de outros licenciados
// (sempre anônimas), feirões de cadastro e demografia da cidade.

import { addDays, format } from "date-fns"
import type { Concorrente } from "./types"

const dia = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd")

// ---------------------------------------------------------------------------
// Regiões (liga ao BAIRROS_GEO pelo bairroId)
// ---------------------------------------------------------------------------

export interface RegiaoMercado {
  bairroId: string
  nome: string
  domicilios: number // proxy de UCs (ANEEL, mock)
  clientesIgreen: number // base interna (mock)
  leadsOutros: number // ações de outros licenciados nos últimos 30 dias (anônimo)
  ultimoFeiraoId?: string
}

export const REGIOES_MERCADO: RegiaoMercado[] = [
  { bairroId: "santa-monica", nome: "Santa Mônica", domicilios: 14200, clientesIgreen: 410, leadsOutros: 14, ultimoFeiraoId: "f1" },
  { bairroId: "tibery", nome: "Tibery", domicilios: 9800, clientesIgreen: 190, leadsOutros: 9, ultimoFeiraoId: "f4" },
  { bairroId: "planalto", nome: "Planalto", domicilios: 7600, clientesIgreen: 520, leadsOutros: 6, ultimoFeiraoId: "f2" },
  { bairroId: "umuarama", nome: "Umuarama", domicilios: 8900, clientesIgreen: 95, leadsOutros: 3, ultimoFeiraoId: "f5" },
  { bairroId: "brasil", nome: "Brasil", domicilios: 8100, clientesIgreen: 160, leadsOutros: 7, ultimoFeiraoId: "f3" },
  { bairroId: "saraiva", nome: "Saraiva", domicilios: 6900, clientesIgreen: 75, leadsOutros: 2 },
  { bairroId: "martins", nome: "Martins", domicilios: 7300, clientesIgreen: 210, leadsOutros: 8 },
  { bairroId: "custodio-pereira", nome: "Custódio Pereira", domicilios: 6200, clientesIgreen: 110, leadsOutros: 4 },
]

export function penetracao(r: RegiaoMercado): number {
  return r.clientesIgreen / r.domicilios
}

// Regiões fortes para o negócio: muitos domicílios sem cliente e pouca
// atividade — onde a iGreen ainda não tem impacto.
export function scoreOportunidadeMercado(r: RegiaoMercado): number {
  const semCobertura = 1 - penetracao(r) * 12 // penaliza penetração
  const tamanho = r.domicilios / 14200
  const poucaDisputa = 1 - r.leadsOutros / 15
  return Math.round(Math.max(0, Math.min(1, semCobertura * 0.5 + tamanho * 0.3 + poucaDisputa * 0.2)) * 100)
}

// ---------------------------------------------------------------------------
// Feirões — tenda + evento rápido de cadastro; nº de cadastros é o dado-chave
// ---------------------------------------------------------------------------

export interface Feirao {
  id: string
  nome: string
  bairroId: string
  lat: number
  lng: number
  data: string // ISO
  cadastros: number
  status: "realizado" | "programado"
}

export const FEIROES: Feirao[] = [
  { id: "f1", nome: "Feirão Santa Mônica", bairroId: "santa-monica", lat: -18.9415, lng: -48.2385, data: dia(-58), cadastros: 214, status: "realizado" },
  { id: "f2", nome: "Feirão Planalto", bairroId: "planalto", lat: -18.9005, lng: -48.3155, data: dia(-21), cadastros: 158, status: "realizado" },
  { id: "f3", nome: "Feirão Av. JK · Brasil", bairroId: "brasil", lat: -18.9045, lng: -48.2805, data: dia(-140), cadastros: 96, status: "realizado" },
  { id: "f4", nome: "Feirão Tibery", bairroId: "tibery", lat: -18.9082, lng: -48.2418, data: dia(-42), cadastros: 132, status: "realizado" },
  { id: "f5", nome: "Feirão Umuarama", bairroId: "umuarama", lat: -18.8875, lng: -48.2582, data: dia(6), cadastros: 0, status: "programado" },
]

// ---------------------------------------------------------------------------
// Cidade — demografia + contexto de energia (mock, fontes: IBGE/ANEEL)
// ---------------------------------------------------------------------------

export const CIDADE = {
  nome: "Uberlândia",
  uf: "MG",
  populacao: 713_224,
  domicilios: 240_612,
  rendaMediaDomiciliar: 3480, // R$
  distribuidora: "CEMIG D",
  clientesIgreen: 5_480,
}

export function penetracaoCidade(): number {
  return CIDADE.clientesIgreen / CIDADE.domicilios
}

// Predominância entre assinantes de energia por assinatura na região (mock)
export const PREDOMINANCIA: { marca: Concorrente | "iGreen"; share: number }[] = [
  { marca: "Bulbe", share: 0.24 },
  { marca: "Cemig Sim", share: 0.21 },
  { marca: "iGreen", share: 0.16 },
  { marca: "Energia Livre", share: 0.12 },
  { marca: "Órigo", share: 0.08 },
  { marca: "Outra", share: 0.19 },
]

export interface Parceiro {
  nome: string
  tipo: string
}

export const PARCEIROS: Parceiro[] = [
  { nome: "Rede Big Lar", tipo: "Eletromóveis · 4 lojas" },
  { nome: "Imobiliária Trindade", tipo: "Locação residencial" },
  { nome: "Coop Vale do Cerrado", tipo: "Cooperativa rural" },
  { nome: "Atacadão das Tintas", tipo: "Material de construção" },
]

export function totalCadastrosFeiroes(): number {
  return FEIROES.reduce((a, f) => a + f.cadastros, 0)
}

// ---------------------------------------------------------------------------
// Clientes iGreen no mapa — casas já conquistadas (mock, anônimas).
// Servem para o licenciado NÃO bater nessa porta para captação e para
// enxergar onde a base já está concentrada.
// ---------------------------------------------------------------------------

export interface ClienteIgreenPonto {
  id: string
  lat: number
  lng: number
  desdeMeses: number // há quantos meses é cliente
}

const CENTRO_POR_BAIRRO: Record<string, [number, number]> = {
  "santa-monica": [-18.939, -48.241],
  tibery: [-18.906, -48.244],
  planalto: [-18.902, -48.317],
  umuarama: [-18.889, -48.256],
  brasil: [-18.902, -48.283],
  saraiva: [-18.935, -48.266],
  martins: [-18.912, -48.297],
  "custodio-pereira": [-18.897, -48.225],
}

// densidade proporcional à base de clientes de cada região
const PONTOS_POR_BAIRRO: [string, number][] = [
  ["santa-monica", 8],
  ["tibery", 5],
  ["planalto", 9],
  ["umuarama", 3],
  ["brasil", 5],
  ["saraiva", 3],
  ["martins", 6],
  ["custodio-pereira", 4],
]

function jitterDet(seed: number): number {
  return ((Math.sin(seed * 91.7) * 47453.5453) % 1 + 1) % 1 - 0.5
}

export const CLIENTES_IGREEN_PONTOS: ClienteIgreenPonto[] = PONTOS_POR_BAIRRO.flatMap(([bairroId, qtd], bi) => {
  const [lat, lng] = CENTRO_POR_BAIRRO[bairroId]
  return Array.from({ length: qtd }, (_, i) => {
    const seed = bi * 100 + i * 13
    return {
      id: `cli-${bairroId}-${i}`,
      lat: lat + jitterDet(seed) * 0.011,
      lng: lng + jitterDet(seed + 7) * 0.013,
      desdeMeses: 2 + ((seed * 7) % 30),
    }
  })
})
