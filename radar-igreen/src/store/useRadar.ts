import { create } from "zustand"
import { addDays, format, parseISO } from "date-fns"
import type { Concorrente, Evento, Lead, MotivoNegativa, Origem, PontoRede, ProximaAcao, StatusLead } from "@/data/types"
import { MOTIVO_LABEL } from "@/data/types"
import { gerarPontosRede, gerarSeed, SEED_VERSION } from "@/data/leads.seed"
import { calcularScoreSync } from "@/ai"

const STORAGE_KEY = "radar-igreen-v2"

export type ViewSalva = "todos" | "hoje" | "winback" | "esfriando" | "fechados"
export type ModoLeads = "tabela" | "kanban"

// Checklist de primeiro uso (padrão HubSpot/Bigin) — completa sozinho pelas
// ações reais, persiste fora do seed.
export interface OnboardingState {
  registro: boolean
  lead: boolean
  retorno: boolean
  mapa: boolean
  dispensado: boolean
}

const ONBOARDING_KEY = "radar-onboarding-v1"

function carregarOnboarding(): OnboardingState {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY)
    if (raw) return JSON.parse(raw) as OnboardingState
  } catch {
    // segue com o padrão
  }
  return { registro: false, lead: false, retorno: false, mapa: false, dispensado: false }
}

export interface ResultadoRegistro {
  resultado: "fechou" | "pediu_retorno" | "negativa"
  motivoNegativa?: MotivoNegativa
  concorrente?: Concorrente
  vencimentoContrato?: string
  retorno?: ProximaAcao
  nota?: string
  viaVoz?: boolean
}

interface RadarState {
  leads: Lead[]
  pontosRede: PontoRede[]
  firstUse: boolean
  reduceMotion: boolean
  carregando: boolean
  onboarding: OnboardingState

  // UI global
  modoLeads: ModoLeads
  viewSalva: ViewSalva
  leadDetalheId: string | null
  registroRapidoAberto: boolean
  registroRapidoLeadId: string | null
  registroRapidoBairro: string | null
  novoLeadAberto: boolean
  desfazer: { leads: Lead[]; mensagem: string } | null

  // ações UI
  setModoLeads: (m: ModoLeads) => void
  setViewSalva: (v: ViewSalva) => void
  abrirDetalhe: (id: string | null) => void
  abrirRegistroRapido: (leadId?: string, bairro?: string) => void
  fecharRegistroRapido: () => void
  setNovoLeadAberto: (aberto: boolean) => void

  // ações de negócio
  registrarResultado: (leadId: string, r: ResultadoRegistro) => void
  moverStatus: (leadId: string, status: StatusLead, extras?: Partial<Lead>) => void
  agendarRetorno: (leadId: string, acao: ProximaAcao) => void
  atualizarLead: (leadId: string, patch: Partial<Lead>) => void
  adicionarObservacao: (leadId: string, texto: string) => void
  adicionarAnexo: (leadId: string, nomeArquivo: string) => void
  removerEvento: (leadId: string, eventoId: string) => void
  criarLead: (dados: { nome: string; bairro: string; endereco?: string; telefone?: string; origem: Origem }) => Lead
  importarLeads: (linhas: LinhaImportacao[]) => { importados: number; duplicados: number }
  agendarRetornoLote: (ids: string[], acao: ProximaAcao) => void
  marcarSemInteresseLote: (ids: string[]) => void
  excluirLote: (ids: string[]) => void
  desfazerUltimo: () => void

  marcarOnboarding: (passo: keyof Omit<OnboardingState, "dispensado">) => void
  dispensarOnboarding: () => void

  // dev
  resetSeed: () => void
  setFirstUse: (v: boolean) => void
  setReduceMotion: (v: boolean) => void
  terminarCarregamento: () => void
}

export interface LinhaImportacao {
  nome: string
  telefone?: string
  bairro?: string
  endereco?: string
  cidade?: string
  uf?: string
  origem?: Origem
}

// coordenadas aproximadas por bairro para leads criados/importados sem GPS
const BAIRRO_COORDS: Record<string, [number, number]> = {
  "Santa Mônica": [-18.939, -48.241],
  Tibery: [-18.906, -48.244],
  Planalto: [-18.902, -48.317],
  Umuarama: [-18.889, -48.256],
  Brasil: [-18.902, -48.283],
  Saraiva: [-18.935, -48.266],
}

function coordsParaBairro(bairro: string): [number, number] {
  const [lat, lng] = BAIRRO_COORDS[bairro] ?? [-18.9186, -48.2772]
  const jitter = () => (Math.random() - 0.5) * 0.008
  return [lat + jitter(), lng + jitter()]
}

let evSeq = 1000
function novoEvento(tipo: Evento["tipo"], resultado?: Evento["resultado"], detalhe?: string): Evento {
  evSeq++
  return { id: `ev-user-${evSeq}`, data: format(new Date(), "yyyy-MM-dd"), tipo, resultado, detalhe }
}

function recalcularScores(leads: Lead[]): Lead[] {
  return leads.map((l) => ({ ...l, score: calcularScoreSync(l) }))
}

interface Persistido {
  version: number
  leads: Lead[]
  firstUse: boolean
  reduceMotion: boolean
}

function carregar(): { leads: Lead[]; firstUse: boolean; reduceMotion: boolean } {
  const params = new URLSearchParams(window.location.search)
  const forceFirstUse = params.get("firstUse") === "1"
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Persistido
      if (p.version === SEED_VERSION && Array.isArray(p.leads)) {
        return {
          leads: recalcularScores(p.leads),
          firstUse: forceFirstUse || p.firstUse,
          reduceMotion: p.reduceMotion,
        }
      }
    }
  } catch {
    // seed limpo em caso de dado corrompido
  }
  return { leads: recalcularScores(gerarSeed()), firstUse: forceFirstUse, reduceMotion: false }
}

function salvar(state: Pick<RadarState, "leads" | "firstUse" | "reduceMotion">) {
  const p: Persistido = {
    version: SEED_VERSION,
    leads: state.leads,
    firstUse: state.firstUse,
    reduceMotion: state.reduceMotion,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
  } catch {
    // localStorage cheio/indisponível: protótipo segue em memória
  }
}

// Regra central de transição — aplicada por kanban, tabela e registro rápido.
// negativa + vencimentoContrato → retorno win-back automático ~60 dias antes.
export function aplicarNegativa(
  lead: Lead,
  motivo: MotivoNegativa,
  concorrente?: Concorrente,
  vencimentoContrato?: string,
  nota?: string,
  viaVoz?: boolean,
): Lead {
  const eventos = [
    ...lead.eventos,
    novoEvento(viaVoz ? "voz" : "abordagem", "negativa", nota ?? MOTIVO_LABEL[motivo]),
  ]
  if (vencimentoContrato) {
    let dataWinBack = addDays(parseISO(vencimentoContrato + "-01"), -60)
    if (dataWinBack <= new Date()) dataWinBack = addDays(new Date(), 1)
    return {
      ...lead,
      status: "retorno",
      motivoNegativa: motivo,
      concorrente,
      vencimentoContrato,
      winBack: true,
      proximaAcao: {
        tipo: "visita",
        data: format(dataWinBack, "yyyy-MM-dd"),
        nota: `Win-back: contrato ${concorrente ?? "do concorrente"} vencendo`,
      },
      eventos: [
        ...eventos,
        novoEvento("mudanca_status", undefined, "Vencimento anotado → retorno win-back automático"),
      ],
    }
  }
  return {
    ...lead,
    status: "negativa",
    motivoNegativa: motivo,
    concorrente,
    vencimentoContrato,
    proximaAcao: undefined,
    winBack: false,
    eventos,
  }
}

export const useRadar = create<RadarState>((set, get) => {
  const inicial = carregar()

  const marcarPasso = (passo: keyof Omit<OnboardingState, "dispensado">) => {
    const ob = get().onboarding
    if (ob[passo]) return
    const novo = { ...ob, [passo]: true }
    set({ onboarding: novo })
    try {
      localStorage.setItem(ONBOARDING_KEY, JSON.stringify(novo))
    } catch {
      // sem persistência, segue em memória
    }
  }

  const commit = (leads: Lead[], desfazer?: { mensagem: string } | null) => {
    const anterior = get().leads
    const próximo = recalcularScores(leads)
    set({
      leads: próximo,
      desfazer: desfazer ? { leads: anterior, mensagem: desfazer.mensagem } : get().desfazer,
    })
    salvar({ leads: próximo, firstUse: get().firstUse, reduceMotion: get().reduceMotion })
  }

  return {
    leads: inicial.leads,
    pontosRede: gerarPontosRede(),
    firstUse: inicial.firstUse,
    reduceMotion: inicial.reduceMotion,
    carregando: true,
    onboarding: carregarOnboarding(),

    modoLeads: "tabela",
    viewSalva: "todos",
    leadDetalheId: null,
    registroRapidoAberto: false,
    registroRapidoLeadId: null,
    registroRapidoBairro: null,
    novoLeadAberto: false,
    desfazer: null,

    setModoLeads: (m) => set({ modoLeads: m }),
    setViewSalva: (v) => set({ viewSalva: v }),
    abrirDetalhe: (id) => set({ leadDetalheId: id }),
    abrirRegistroRapido: (leadId, bairro) =>
      set({ registroRapidoAberto: true, registroRapidoLeadId: leadId ?? null, registroRapidoBairro: bairro ?? null }),
    fecharRegistroRapido: () => set({ registroRapidoAberto: false, registroRapidoLeadId: null, registroRapidoBairro: null }),
    setNovoLeadAberto: (aberto) => set({ novoLeadAberto: aberto }),

    registrarResultado: (leadId, r) => {
      const leads = get().leads.map((lead) => {
        if (lead.id !== leadId) return lead
        if (r.resultado === "fechou") {
          return {
            ...lead,
            status: "fechado" as StatusLead,
            proximaAcao: undefined,
            eventos: [...lead.eventos, novoEvento(r.viaVoz ? "voz" : "abordagem", "fechou", r.nota ?? "Fechou!")],
          }
        }
        if (r.resultado === "pediu_retorno") {
          return {
            ...lead,
            status: "retorno" as StatusLead,
            proximaAcao: r.retorno,
            eventos: [
              ...lead.eventos,
              novoEvento(r.viaVoz ? "voz" : "abordagem", "pediu_retorno", r.nota ?? "Pediu retorno"),
            ],
          }
        }
        return aplicarNegativa(lead, r.motivoNegativa!, r.concorrente, r.vencimentoContrato, r.nota, r.viaVoz)
      })
      const nome = get().leads.find((l) => l.id === leadId)?.nome ?? "lead"
      commit(leads, { mensagem: `Registro em ${nome}` })
      marcarPasso("registro")
      if (r.resultado === "pediu_retorno") marcarPasso("retorno")
      if (get().firstUse) {
        set({ firstUse: false })
        salvar({ leads: get().leads, firstUse: false, reduceMotion: get().reduceMotion })
      }
    },

    moverStatus: (leadId, status, extras) => {
      const leads = get().leads.map((lead) => {
        if (lead.id !== leadId) return lead
        if (status === "negativa" && extras?.motivoNegativa) {
          return aplicarNegativa(lead, extras.motivoNegativa, extras.concorrente, extras.vencimentoContrato)
        }
        return {
          ...lead,
          ...extras,
          status,
          eventos: [...lead.eventos, novoEvento("mudanca_status", undefined, `Movido para ${status}`)],
        }
      })
      commit(leads)
    },

    agendarRetorno: (leadId, acao) => {
      const leads = get().leads.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              proximaAcao: acao,
              status: (lead.status === "novo" || lead.status === "negativa" ? "retorno" : lead.status) as StatusLead,
              eventos: [...lead.eventos, novoEvento("nota", undefined, "Retorno agendado")],
            }
          : lead,
      )
      commit(leads)
      marcarPasso("retorno")
    },

    atualizarLead: (leadId, patch) => {
      commit(get().leads.map((l) => (l.id === leadId ? { ...l, ...patch } : l)))
    },

    adicionarObservacao: (leadId, texto) => {
      commit(
        get().leads.map((l) =>
          l.id === leadId ? { ...l, eventos: [...l.eventos, novoEvento("nota", undefined, texto)] } : l,
        ),
      )
    },

    adicionarAnexo: (leadId, nomeArquivo) => {
      commit(
        get().leads.map((l) =>
          l.id === leadId ? { ...l, eventos: [...l.eventos, novoEvento("anexo", undefined, nomeArquivo)] } : l,
        ),
      )
    },

    removerEvento: (leadId, eventoId) => {
      commit(
        get().leads.map((l) =>
          l.id === leadId ? { ...l, eventos: l.eventos.filter((e) => e.id !== eventoId) } : l,
        ),
        { mensagem: "Registro removido do histórico" },
      )
    },

    criarLead: (dados) => {
      const id = `lead-user-${Date.now()}`
      const [lat, lng] = coordsParaBairro(dados.bairro)
      const lead: Lead = {
        id,
        nome: dados.nome,
        bairro: dados.bairro,
        cidade: "Uberlândia",
        uf: "MG",
        endereco: dados.endereco,
        telefone: dados.telefone,
        lat,
        lng,
        status: "novo",
        origem: dados.origem,
        winBack: false,
        score: 0,
        criadoEm: format(new Date(), "yyyy-MM-dd"),
        eventos: [novoEvento("abordagem", undefined, "Lead criado")],
      }
      commit([lead, ...get().leads])
      marcarPasso("lead")
      if (get().firstUse) {
        set({ firstUse: false })
        salvar({ leads: get().leads, firstUse: false, reduceMotion: get().reduceMotion })
      }
      return lead
    },

    importarLeads: (linhas) => {
      const existentes = get().leads
      const nomes = new Set(existentes.map((l) => l.nome.trim().toLowerCase()))
      const fones = new Set(existentes.map((l) => (l.telefone ?? "").replace(/\D/g, "")).filter((t) => t.length >= 8))

      const novos: Lead[] = []
      let duplicados = 0
      for (const linha of linhas) {
        const nome = linha.nome.trim()
        if (!nome) continue
        const fone = (linha.telefone ?? "").replace(/\D/g, "")
        if (nomes.has(nome.toLowerCase()) || (fone.length >= 8 && fones.has(fone))) {
          duplicados++
          continue
        }
        const bairro = linha.bairro?.trim() || "Santa Mônica"
        const [lat, lng] = coordsParaBairro(bairro)
        novos.push({
          id: `lead-imp-${Date.now()}-${novos.length}`,
          nome,
          bairro,
          cidade: linha.cidade?.trim() || "Uberlândia",
          uf: (linha.uf?.trim() || "MG").toUpperCase(),
          endereco: linha.endereco?.trim() || undefined,
          telefone: linha.telefone?.trim() || undefined,
          lat,
          lng,
          status: "novo",
          origem: linha.origem ?? "porta",
          winBack: false,
          score: 0,
          criadoEm: format(new Date(), "yyyy-MM-dd"),
          eventos: [novoEvento("nota", undefined, "Importado de planilha")],
        })
        nomes.add(nome.toLowerCase())
        if (fone.length >= 8) fones.add(fone)
      }

      if (novos.length) {
        commit([...novos, ...existentes], { mensagem: `${novos.length} lead(s) importado(s)` })
        marcarPasso("lead")
      }
      return { importados: novos.length, duplicados }
    },

    agendarRetornoLote: (ids, acao) => {
      const leads = get().leads.map((lead) =>
        ids.includes(lead.id)
          ? {
              ...lead,
              proximaAcao: acao,
              status: (lead.status === "novo" || lead.status === "negativa" ? "retorno" : lead.status) as StatusLead,
              eventos: [...lead.eventos, novoEvento("nota", undefined, "Retorno agendado (em lote)")],
            }
          : lead,
      )
      commit(leads, { mensagem: `Retorno agendado para ${ids.length} leads` })
    },

    marcarSemInteresseLote: (ids) => {
      const leads = get().leads.map((lead) =>
        ids.includes(lead.id) ? aplicarNegativa(lead, "sem_interesse") : lead,
      )
      commit(leads, { mensagem: `${ids.length} leads marcados sem interesse` })
    },

    excluirLote: (ids) => {
      commit(
        get().leads.filter((l) => !ids.includes(l.id)),
        { mensagem: `${ids.length} leads excluídos` },
      )
    },

    marcarOnboarding: (passo) => marcarPasso(passo),

    dispensarOnboarding: () => {
      const novo = { ...get().onboarding, dispensado: true }
      set({ onboarding: novo })
      try {
        localStorage.setItem(ONBOARDING_KEY, JSON.stringify(novo))
      } catch {
        // segue em memória
      }
    },

    desfazerUltimo: () => {
      const d = get().desfazer
      if (!d) return
      set({ desfazer: null })
      commit(d.leads)
    },

    resetSeed: () => {
      const leads = recalcularScores(gerarSeed())
      set({ leads, desfazer: null })
      salvar({ leads, firstUse: get().firstUse, reduceMotion: get().reduceMotion })
    },

    setFirstUse: (v) => {
      set({ firstUse: v })
      salvar({ leads: get().leads, firstUse: v, reduceMotion: get().reduceMotion })
    },

    setReduceMotion: (v) => {
      set({ reduceMotion: v })
      salvar({ leads: get().leads, firstUse: get().firstUse, reduceMotion: v })
      document.documentElement.classList.toggle("reduce-motion", v)
    },

    terminarCarregamento: () => set({ carregando: false }),
  }
})

// Leads visíveis: em primeiro uso a carteira própria fica vazia,
// mas o agregado (mapa/leitura de região) continua populado.
export function leadsVisiveis(state: { leads: Lead[]; firstUse: boolean }): Lead[] {
  return state.firstUse ? [] : state.leads
}
