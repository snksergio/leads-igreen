// Modo Ilustração — a mesma lente pinta as formas estilizadas; muda só a base
// cartográfica. Formas SVG custom (traço à mão), clicáveis como os polígonos.

import { useMemo } from "react"
import { useRadar } from "@/store/useRadar"
import { useTerritorio } from "@/store/useTerritorio"
import { filtrarLeadsTerritorio } from "@/lib/territorio"
import { BAIRROS_GEO, estadoEfetivo } from "@/data/bairros.geo"
import { ESTADO_DOMINIO_COR, opacidadeOportunidade, OPORTUNIDADE_COR } from "@/lib/tokens"

interface Forma {
  id: string
  d: string
  labelX: number
  labelY: number
}

const FORMAS: Forma[] = [
  {
    id: "planalto",
    d: "M40,170 Q60,120 130,125 Q195,130 200,195 Q203,255 150,275 Q80,290 50,240 Q30,205 40,170 Z",
    labelX: 120,
    labelY: 205,
  },
  {
    id: "umuarama",
    d: "M300,55 Q370,30 440,55 Q490,75 480,130 Q470,175 400,180 Q330,183 305,140 Q285,95 300,55 Z",
    labelX: 390,
    labelY: 115,
  },
  {
    id: "tibery",
    d: "M520,90 Q600,70 660,110 Q710,145 690,205 Q670,255 595,250 Q525,245 510,185 Q500,130 520,90 Z",
    labelX: 600,
    labelY: 165,
  },
  {
    id: "brasil",
    d: "M255,210 Q320,195 385,215 Q440,232 430,290 Q420,340 350,345 Q280,348 255,300 Q238,252 255,210 Z",
    labelX: 340,
    labelY: 278,
  },
  {
    id: "santa-monica",
    d: "M480,290 Q555,270 630,300 Q690,325 670,390 Q650,450 565,450 Q485,448 465,385 Q452,330 480,290 Z",
    labelX: 565,
    labelY: 370,
  },
  {
    id: "saraiva",
    d: "M280,380 Q345,365 405,385 Q455,403 445,455 Q433,500 360,502 Q290,503 272,455 Q260,412 280,380 Z",
    labelX: 358,
    labelY: 442,
  },
  {
    id: "martins",
    d: "M188,300 Q220,288 248,305 Q268,320 260,350 Q250,378 215,378 Q182,376 176,345 Q172,318 188,300 Z",
    labelX: 219,
    labelY: 338,
  },
  {
    id: "custodio-pereira",
    d: "M700,230 Q740,218 768,240 Q788,258 780,288 Q770,314 735,314 Q702,312 694,282 Q688,252 700,230 Z",
    labelX: 737,
    labelY: 270,
  },
]

export function MapaIlustracao() {
  const { leads, pontosRede, firstUse } = useRadar()
  const { lente, filtros, bairroSelecionadoId, selecionarBairro, setHoverBairro, hoverBairroId } = useTerritorio()

  const meusLeads = useMemo(
    () => filtrarLeadsTerritorio(firstUse ? [] : leads, filtros, lente),
    [leads, firstUse, filtros, lente],
  )

  const porBairro = useMemo(() => {
    const m = new Map<string, { total: number; retornos: number }>()
    for (const b of BAIRROS_GEO) m.set(b.nome, { total: 0, retornos: 0 })
    // densidade da lente Operação usa o agregado (chega cheia): leads completos
    for (const l of leads) {
      const v = m.get(l.bairro)
      if (v) {
        v.total++
        if (l.status === "retorno") v.retornos++
      }
    }
    return m
  }, [leads])

  const maxTotal = Math.max(1, ...[...porBairro.values()].map((v) => v.total))

  const zonaQuenteId = useMemo(() => {
    let melhor = "tibery"
    let max = -1
    for (const b of BAIRROS_GEO) {
      const v = porBairro.get(b.nome) ?? { total: 0, retornos: 0 }
      const calor = v.retornos * 2 + v.total
      if (calor > max) {
        max = calor
        melhor = b.id
      }
    }
    return melhor
  }, [porBairro])

  const top2Oportunidade = useMemo(
    () => [...BAIRROS_GEO].sort((a, b) => b.scoreOportunidade - a.scoreOportunidade).slice(0, 2).map((b) => b.id),
    [],
  )

  function preenchimento(id: string): { fill: string; opacity: number; stroke: string; dash?: string } {
    const agg = BAIRROS_GEO.find((b) => b.id === id)!
    if (lente === "dominio") {
      const estado = estadoEfetivo(agg)
      const cor = ESTADO_DOMINIO_COR[estado]
      const marcas = filtros.concorrentes
      const temMarca = marcas.length === 0 || marcas.some((m) => (agg.registrosCampo[m] ?? 0) > 0)
      return {
        fill: temMarca ? cor : "#e5e5e5",
        opacity: temMarca ? 0.35 : 0.15,
        stroke: temMarca ? cor : "#d4d4d4",
        dash: estado === "pouco_dado" ? "5 4" : undefined,
      }
    }
    if (lente === "oportunidade") {
      const destaque = top2Oportunidade.includes(id)
      return {
        fill: OPORTUNIDADE_COR,
        opacity: opacidadeOportunidade(agg.scoreOportunidade),
        stroke: destaque ? OPORTUNIDADE_COR : "#a3a3a3",
        dash: destaque ? "7 5" : undefined,
      }
    }
    // operação: densidade de atividade (agregado)
    const dados = porBairro.get(agg.nome) ?? { total: 0, retornos: 0 }
    return {
      fill: "#059669",
      opacity: 0.08 + (dados.total / maxTotal) * 0.45,
      stroke: "#047857",
    }
  }

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden bg-neutral-100 p-6">
      <svg
        viewBox="0 0 810 540"
        className="max-h-full w-full max-w-5xl"
        role="img"
        aria-label="Mapa estilizado da região por bairros"
      >
        {/* vias estilizadas */}
        <path d="M0,260 Q370,230 810,270" stroke="#e5e5e5" strokeWidth="10" fill="none" />
        <path d="M360,0 Q380,270 350,540" stroke="#e5e5e5" strokeWidth="8" fill="none" />
        <path d="M80,480 Q400,420 780,470" stroke="#eeeeee" strokeWidth="6" fill="none" />

        {FORMAS.map((f) => {
          const agg = BAIRROS_GEO.find((b) => b.id === f.id)!
          const p = preenchimento(f.id)
          const selecionado = bairroSelecionadoId === f.id
          const hover = hoverBairroId === f.id
          const dados = porBairro.get(agg.nome) ?? { total: 0, retornos: 0 }
          const nLeadsRecorte = meusLeads.filter((l) => l.bairro === agg.nome).length
          return (
            <g
              key={f.id}
              className="cursor-pointer"
              onClick={() => selecionarBairro(selecionado ? null : f.id)}
              onMouseEnter={() => setHoverBairro(f.id)}
              onMouseLeave={() => setHoverBairro(null)}
            >
              <path
                d={f.d}
                fill={p.fill}
                fillOpacity={p.opacity + (hover || selecionado ? 0.12 : 0)}
                stroke={selecionado ? "#171717" : p.stroke}
                strokeOpacity={selecionado ? 0.9 : 0.5}
                strokeWidth={selecionado || hover ? 3 : 1.5}
                strokeDasharray={p.dash}
              >
                <title>{`${agg.nome} — clique para abrir o painel do bairro`}</title>
              </path>
              <text x={f.labelX} y={f.labelY} textAnchor="middle" className="pointer-events-none" fontSize="15" fontWeight="600" fill="#1c1917">
                {agg.nome}
              </text>
              <text x={f.labelX} y={f.labelY + 18} textAnchor="middle" className="pointer-events-none" fontSize="12" fill="#57534e">
                {lente === "oportunidade"
                  ? `score ${agg.scoreOportunidade}`
                  : lente === "dominio"
                    ? `${Object.values(agg.registrosCampo).reduce((a, n) => a + (n ?? 0), 0) + agg.clientesIgreen} sinais`
                    : `${nLeadsRecorte || dados.total} leads · ${dados.retornos} retornos`}
              </text>
            </g>
          )
        })}

        {/* pontos anônimos da rede — só na lente Operação */}
        {lente === "operacao" &&
          pontosRede.map((p, i) => {
            const f = FORMAS[i % 6]
            const ang = (i * 137.5 * Math.PI) / 180
            const raio = 28 + (i % 4) * 13
            return (
              <circle
                key={p.id}
                cx={f.labelX + Math.cos(ang) * raio}
                cy={f.labelY - 8 + Math.sin(ang) * raio * 0.7}
                r={3.5}
                fill="#a8a29e"
                stroke="#fff"
                strokeWidth={1}
                opacity={0.8}
                className="pointer-events-none"
              />
            )
          })}

        {/* zona quente — só na lente Operação */}
        {lente === "operacao" &&
          (() => {
            const f = FORMAS.find((x) => x.id === zonaQuenteId)!
            return (
              <g className="pointer-events-none">
                <ellipse
                  cx={f.labelX}
                  cy={f.labelY - 5}
                  rx={105}
                  ry={72}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  strokeDasharray="7 5"
                />
                <rect x={f.labelX - 46} y={f.labelY - 96} width={92} height={20} rx={10} fill="#f59e0b" />
                <text x={f.labelX} y={f.labelY - 82} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                  ZONA QUENTE
                </text>
              </g>
            )
          })()}
      </svg>
    </div>
  )
}
