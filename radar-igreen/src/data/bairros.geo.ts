// Polígonos APROXIMADOS e desenhados à mão dos bairros seed + 2 vizinhos —
// POC: polígonos plausíveis bastam, sem shapefile oficial.
// Agregados mock coerentes com os 48 leads do seed:
//   Planalto = domínio iGreen · Tibery = domínio Cemig Sim ·
//   Santa Mônica = disputa (Bulbe × iGreen) · Umuarama = pouco dado ·
//   Saraiva e Brasil = alto score de oportunidade.

import type { Concorrente } from "./types"
import type { EstadoDominio } from "@/lib/tokens"

export interface PoligonoGeo {
  type: "Polygon"
  coordinates: number[][][] // [ [ [lng, lat], ... ] ]
}

export interface BairroAgg {
  id: string
  nome: string
  centro: [number, number] // [lat, lng]
  poligono: PoligonoGeo
  registrosCampo: Partial<Record<Concorrente, number>> // fonte: campo (rede agregada)
  clientesIgreen: number // fonte: interno (mock)
  ucsProxy: number // fonte: ANEEL (contexto, mock)
  atividade8Semanas: number[] // abordagens por semana, 8 semanas
  estadoDominio: EstadoDominio
  marcaLider?: Concorrente
  scoreOportunidade: number // 0–100
}

// Piso de sinais: abaixo disso o bairro é "pouco dado" e nenhuma leitura de
// domínio é afirmada.
export const PISO_SINAIS = 8

// Anel irregular ao redor do centro — os raios variados por vértice fazem o
// papel do traço à mão. Garante conter os pins do seed (jitter ≤ ~0.007).
function anel(lat: number, lng: number, raios: number[]): PoligonoGeo {
  const n = raios.length
  const pontos = raios.map((r, i) => {
    const ang = (i / n) * Math.PI * 2
    return [lng + Math.cos(ang) * r * 1.12, lat + Math.sin(ang) * r * 0.92]
  })
  pontos.push([...pontos[0]])
  return { type: "Polygon", coordinates: [pontos] }
}

export function totalSinais(b: BairroAgg): number {
  return Object.values(b.registrosCampo).reduce((a, n) => a + (n ?? 0), 0) + b.clientesIgreen
}

export function totalCampo(b: BairroAgg): number {
  return Object.values(b.registrosCampo).reduce((a, n) => a + (n ?? 0), 0)
}

// Estado efetivo: aplica o piso por cima do estado declarado
export function estadoEfetivo(b: BairroAgg): EstadoDominio {
  if (totalSinais(b) < PISO_SINAIS) return "pouco_dado"
  return b.estadoDominio
}

export const BAIRROS_GEO: BairroAgg[] = [
  {
    id: "santa-monica",
    nome: "Santa Mônica",
    centro: [-18.939, -48.241],
    poligono: anel(-18.939, -48.241, [0.012, 0.015, 0.011, 0.013, 0.016, 0.012, 0.01, 0.014, 0.011, 0.013]),
    registrosCampo: { Bulbe: 12, "Energia Livre": 5, "Cemig Sim": 3, "Não sei": 2 },
    clientesIgreen: 11,
    ucsProxy: 9800,
    atividade8Semanas: [4, 6, 3, 7, 5, 8, 6, 9],
    estadoDominio: "disputa",
    marcaLider: "Bulbe",
    scoreOportunidade: 35,
  },
  {
    id: "tibery",
    nome: "Tibery",
    centro: [-18.906, -48.244],
    poligono: anel(-18.906, -48.244, [0.013, 0.011, 0.014, 0.012, 0.01, 0.015, 0.012, 0.011, 0.013]),
    registrosCampo: { "Cemig Sim": 14, Órigo: 4, Bulbe: 3, "Não sei": 2 },
    clientesIgreen: 6,
    ucsProxy: 7200,
    atividade8Semanas: [5, 4, 6, 5, 7, 4, 5, 6],
    estadoDominio: "dominio_concorrente",
    marcaLider: "Cemig Sim",
    scoreOportunidade: 28,
  },
  {
    id: "planalto",
    nome: "Planalto",
    centro: [-18.902, -48.317],
    poligono: anel(-18.902, -48.317, [0.011, 0.013, 0.01, 0.014, 0.012, 0.011, 0.013, 0.01]),
    registrosCampo: { Comerc: 4, "Energia Livre": 3, "Não sei": 2 },
    clientesIgreen: 18,
    ucsProxy: 5400,
    atividade8Semanas: [6, 5, 7, 6, 4, 6, 5, 4],
    estadoDominio: "dominio_igreen",
    scoreOportunidade: 22,
  },
  {
    id: "umuarama",
    nome: "Umuarama",
    centro: [-18.889, -48.256],
    poligono: anel(-18.889, -48.256, [0.01, 0.012, 0.011, 0.013, 0.01, 0.012, 0.011, 0.01]),
    registrosCampo: { Bulbe: 2, "Não sei": 2 },
    clientesIgreen: 1,
    ucsProxy: 6100,
    atividade8Semanas: [1, 0, 2, 1, 1, 2, 1, 2],
    estadoDominio: "pouco_dado",
    scoreOportunidade: 58,
  },
  {
    id: "brasil",
    nome: "Brasil",
    centro: [-18.902, -48.283],
    poligono: anel(-18.902, -48.283, [0.01, 0.012, 0.011, 0.01, 0.013, 0.011, 0.01, 0.012]),
    registrosCampo: { Evolua: 5, "Energia Livre": 4, "Não sei": 1 },
    clientesIgreen: 8,
    ucsProxy: 5900,
    atividade8Semanas: [3, 4, 2, 5, 4, 3, 5, 4],
    estadoDominio: "disputa",
    marcaLider: "Evolua",
    scoreOportunidade: 84,
  },
  {
    id: "saraiva",
    nome: "Saraiva",
    centro: [-18.935, -48.266],
    poligono: anel(-18.935, -48.266, [0.01, 0.011, 0.012, 0.01, 0.011, 0.013, 0.01, 0.011]),
    registrosCampo: { "Cemig Sim": 3, "Não sei": 2 },
    clientesIgreen: 2,
    ucsProxy: 4800,
    atividade8Semanas: [2, 1, 3, 2, 2, 3, 2, 4],
    estadoDominio: "pouco_dado",
    scoreOportunidade: 91,
  },
  // vizinhos (sem leads seed — contexto da região)
  {
    id: "martins",
    nome: "Martins",
    centro: [-18.912, -48.297],
    poligono: anel(-18.912, -48.297, [0.008, 0.01, 0.009, 0.011, 0.009, 0.008, 0.01, 0.009]),
    registrosCampo: { "Energia Livre": 6, Bulbe: 5, "Não sei": 1 },
    clientesIgreen: 7,
    ucsProxy: 5200,
    atividade8Semanas: [3, 3, 4, 2, 3, 4, 3, 2],
    estadoDominio: "disputa",
    marcaLider: "Energia Livre",
    scoreOportunidade: 45,
  },
  {
    id: "custodio-pereira",
    nome: "Custódio Pereira",
    centro: [-18.897, -48.225],
    poligono: anel(-18.897, -48.225, [0.009, 0.01, 0.008, 0.011, 0.009, 0.01, 0.008, 0.009]),
    registrosCampo: { "Cemig Sim": 3, "Não sei": 1 },
    clientesIgreen: 2,
    ucsProxy: 4300,
    atividade8Semanas: [1, 2, 1, 1, 2, 1, 2, 1],
    estadoDominio: "pouco_dado",
    scoreOportunidade: 62,
  },
]

export function bairroPorId(id: string | null): BairroAgg | null {
  return BAIRROS_GEO.find((b) => b.id === id) ?? null
}

export function bairroPorNome(nome: string): BairroAgg | null {
  return BAIRROS_GEO.find((b) => b.nome === nome) ?? null
}
