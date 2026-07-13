import { create } from "zustand"
import type { Concorrente, MotivoNegativa, Origem, StatusLead } from "@/data/types"
import type { Urgencia } from "@/lib/leads"
import { bairroPorNome } from "@/data/bairros.geo"

export type Lente = "operacao" | "dominio" | "oportunidade"
export type ModoMapa = "ilustracao" | "real"
export type Periodo = "30d" | "90d" | "tudo"
export type TipoSinal = "negativa_marca" | "winback" | "fechado_igreen"

export interface FiltrosTerritorio {
  bairros: string[] // nomes
  periodo: Periodo
  status: StatusLead[]
  // lente Domínio
  concorrentes: Concorrente[]
  tiposSinal: TipoSinal[]
  // lente Operação
  urgencias: Urgencia[]
  motivos: MotivoNegativa[]
  origens: Origem[]
}

export const FILTROS_TERRITORIO_VAZIOS: FiltrosTerritorio = {
  bairros: [],
  periodo: "tudo",
  status: [],
  concorrentes: [],
  tiposSinal: [],
  urgencias: [],
  motivos: [],
  origens: [],
}

interface TerritorioState {
  lente: Lente
  modo: ModoMapa
  filtros: FiltrosTerritorio
  bairroSelecionadoId: string | null
  hoverLeadId: string | null
  hoverBairroId: string | null
  painelColapsado: boolean
  // sincronização mapa ↔ lista
  viewportBounds: [number, number, number, number] | null // [sul, oeste, norte, leste]
  flyTo: { lat: number; lng: number; zoom: number; seq: number } | null
  // camadas da lente Operação (v2 preservada)
  camadaRede: boolean
  camadaZona: boolean

  setLente: (l: Lente) => void
  setModo: (m: ModoMapa) => void
  setFiltros: (f: Partial<FiltrosTerritorio>) => void
  limparFiltros: () => void
  selecionarBairro: (id: string | null) => void
  setHoverLead: (id: string | null) => void
  setHoverBairro: (id: string | null) => void
  setPainelColapsado: (v: boolean) => void
  setViewportBounds: (b: [number, number, number, number] | null) => void
  voarParaBairro: (nome: string) => void
  setCamadaRede: (v: boolean) => void
  setCamadaZona: (v: boolean) => void
  aplicarSugestao: (bairroNome: string) => void
}

let flySeq = 0

export const useTerritorio = create<TerritorioState>((set) => ({
  lente: "operacao",
  modo: "real",
  filtros: FILTROS_TERRITORIO_VAZIOS,
  bairroSelecionadoId: null,
  hoverLeadId: null,
  hoverBairroId: null,
  painelColapsado: false,
  viewportBounds: null,
  flyTo: null,
  camadaRede: true,
  camadaZona: true,

  setLente: (l) => set({ lente: l }),
  setModo: (m) => set({ modo: m }),
  setFiltros: (f) => set((s) => ({ filtros: { ...s.filtros, ...f } })),
  limparFiltros: () => set({ filtros: FILTROS_TERRITORIO_VAZIOS }),
  selecionarBairro: (id) => set({ bairroSelecionadoId: id, painelColapsado: false }),
  setHoverLead: (id) => set({ hoverLeadId: id }),
  setHoverBairro: (id) => set({ hoverBairroId: id }),
  setPainelColapsado: (v) => set({ painelColapsado: v }),
  setViewportBounds: (b) => set({ viewportBounds: b }),
  voarParaBairro: (nome) => {
    const b = bairroPorNome(nome)
    if (!b) return
    flySeq++
    set({ flyTo: { lat: b.centro[0], lng: b.centro[1], zoom: 14, seq: flySeq } })
  },
  setCamadaRede: (v) => set({ camadaRede: v }),
  setCamadaZona: (v) => set({ camadaZona: v }),

  // Sugestão do Radar acionável: ativa a lente Operação com o bairro filtrado
  // e centraliza o mapa.
  aplicarSugestao: (bairroNome) => {
    const b = bairroPorNome(bairroNome)
    flySeq++
    set((s) => ({
      lente: "operacao",
      filtros: { ...s.filtros, bairros: [bairroNome] },
      bairroSelecionadoId: b?.id ?? null,
      flyTo: b ? { lat: b.centro[0], lng: b.centro[1], zoom: 14, seq: flySeq } : s.flyTo,
    }))
  },
}))
