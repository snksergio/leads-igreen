// Recorte territorial: aplica os filtros do módulo Território sobre os leads.
// Filtros que não se aplicam à lente ativa ficam ocultos na UI e NÃO filtram.

import { differenceInCalendarDays } from "date-fns"
import type { Lead } from "@/data/types"
import { isEsfriando, ultimaAtividade, urgenciaDoLead } from "@/lib/leads"
import type { FiltrosTerritorio, Lente } from "@/store/useTerritorio"

export function filtrarLeadsTerritorio(leads: Lead[], filtros: FiltrosTerritorio, lente: Lente): Lead[] {
  let out = leads

  // comuns a todas as lentes
  if (filtros.bairros.length) out = out.filter((l) => filtros.bairros.includes(l.bairro))
  if (filtros.periodo !== "tudo") {
    const dias = filtros.periodo === "30d" ? 30 : 90
    out = out.filter((l) => differenceInCalendarDays(new Date(), ultimaAtividade(l)) <= dias)
  }
  if (filtros.status.length) out = out.filter((l) => filtros.status.includes(l.status))

  if (lente === "dominio") {
    if (filtros.concorrentes.length)
      out = out.filter((l) => l.concorrente && filtros.concorrentes.includes(l.concorrente))
    if (filtros.tiposSinal.length)
      out = out.filter((l) =>
        filtros.tiposSinal.some((t) =>
          t === "negativa_marca"
            ? l.motivoNegativa === "ja_tem_concorrente" && !!l.concorrente
            : t === "winback"
              ? l.winBack
              : l.status === "fechado",
        ),
      )
  }

  if (lente === "operacao") {
    if (filtros.urgencias.length) out = out.filter((l) => filtros.urgencias.includes(urgenciaDoLead(l)))
    if (filtros.motivos.length) out = out.filter((l) => l.motivoNegativa && filtros.motivos.includes(l.motivoNegativa))
    if (filtros.origens.length) out = out.filter((l) => filtros.origens.includes(l.origem))
  }

  return out
}

export interface KpisTerritorio {
  leadsAtivos: number
  retornosHoje: number
  pctNegativasComMarca: number | null // null = sem negativas no recorte
  bairrosComSinal: number
  esfriando: number
}

export function kpisDoRecorte(leads: Lead[]): KpisTerritorio {
  const ativos = leads.filter((l) => ["novo", "em_conversa", "retorno"].includes(l.status))
  const retornosHoje = leads.filter((l) => ["hoje", "atrasada"].includes(urgenciaDoLead(l))).length
  const negativas = leads.filter((l) => l.motivoNegativa)
  const comMarca = negativas.filter((l) => l.motivoNegativa === "ja_tem_concorrente" && l.concorrente)
  return {
    leadsAtivos: ativos.length,
    retornosHoje,
    pctNegativasComMarca: negativas.length ? Math.round((comMarca.length / negativas.length) * 100) : null,
    bairrosComSinal: new Set(leads.map((l) => l.bairro)).size,
    esfriando: leads.filter(isEsfriando).length,
  }
}

export function contarFiltrosTerritorio(f: FiltrosTerritorio, lente: Lente): number {
  let n = f.bairros.length + f.status.length + (f.periodo !== "tudo" ? 1 : 0)
  if (lente === "dominio") n += f.concorrentes.length + f.tiposSinal.length
  if (lente === "operacao") n += f.urgencias.length + f.motivos.length + f.origens.length
  return n
}
