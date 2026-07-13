// Stand-ins de tokens do design system — fonte única de cor de marca e de
// estado territorial. Quando o registry do iGreen DS existir, este arquivo
// passa a reexportar os tokens oficiais (nenhum outro arquivo tem hex).

import type { Concorrente } from "@/data/types"

// Cada marca com cor própria, consistente no sistema inteiro (chips, barras,
// polígonos, legenda).
export const MARCA_COR: Record<Concorrente, string> = {
  "Energia Livre": "#0284c7",
  Comerc: "#7c3aed",
  "Energia de Todos": "#ea580c",
  "Cemig Sim": "#e11d48",
  Bulbe: "#d97706",
  Órigo: "#0d9488",
  Evolua: "#65a30d",
  Outra: "#64748b",
  "Não sei": "#a8a29e",
}

export const IGREEN_COR = "#059669"

export type EstadoDominio = "dominio_igreen" | "disputa" | "dominio_concorrente" | "pouco_dado"

export const ESTADO_DOMINIO_COR: Record<EstadoDominio, string> = {
  dominio_igreen: IGREEN_COR,
  disputa: "#d97706",
  dominio_concorrente: "#e11d48",
  pouco_dado: "#a3a3a3",
}

export const ESTADO_DOMINIO_LABEL: Record<EstadoDominio, string> = {
  dominio_igreen: "Domínio iGreen",
  disputa: "Em disputa",
  dominio_concorrente: "Domínio de concorrente",
  pouco_dado: "Pouco dado",
}

// Lente Oportunidade: gradiente de uma cor só por score (0–100)
export const OPORTUNIDADE_COR = "#7c3aed"

export function opacidadeOportunidade(score: number): number {
  return 0.08 + (score / 100) * 0.5
}
