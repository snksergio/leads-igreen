// Visão Brasil — o macro da empresa: como a iGreen está representada por
// estado (clientes vs não clientes, rede, atuação). Tile grid map: cada UF é
// um bloco posicionado geograficamente — leitura macro sem geodata pesada.

import { useEffect, useMemo, useState } from "react"
import { Building2, Flag, TrendingUp, Users } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import {
  ACAO_SUGERIDA,
  penetracaoUf,
  STATUS_ATUACAO_LABEL,
  statusAtuacao,
  totaisBrasil,
  UFS,
  type UfDado,
} from "@/data/brasil.seed"

const fmt = (n: number) => n.toLocaleString("pt-BR")
const fmtPct = (n: number) => `${(n * 100).toFixed(2).replace(".", ",")}%`
const fmtCompacto = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n)

const COR_STATUS: Record<string, string> = {
  forte: "#047857",
  crescendo: "#10b981",
  iniciando: "#86efac",
  sem_atuacao: "#e5e5e5",
}

// ---------------------------------------------------------------------------
// mapa geográfico real do Brasil — malha oficial simplificada do IBGE
// (API pública de malhas, qualidade mínima), projetada em SVG.
// Se a API falhar (offline), cai no tile grid map abaixo.
// ---------------------------------------------------------------------------

const IBGE_MALHA_URL =
  "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?intrarregiao=UF&qualidade=minima&formato=application/vnd.geo+json"

// código IBGE da UF → sigla
const CODIGO_UF: Record<string, string> = {
  "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
  "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
  "31": "MG", "32": "ES", "33": "RJ", "35": "SP",
  "41": "PR", "42": "SC", "43": "RS",
  "50": "MS", "51": "MT", "52": "GO", "53": "DF",
}

interface FeatureUf {
  sigla: string
  aneis: number[][][] // anéis [ [lng,lat], ... ]
}

function extrairFeatures(geojson: { features?: { properties?: { codarea?: string }; geometry?: { type: string; coordinates: unknown } }[] }): FeatureUf[] {
  const out: FeatureUf[] = []
  for (const f of geojson.features ?? []) {
    const sigla = CODIGO_UF[String(f.properties?.codarea ?? "")]
    if (!sigla || !f.geometry) continue
    const aneis: number[][][] = []
    if (f.geometry.type === "Polygon") {
      for (const anel of f.geometry.coordinates as number[][][]) aneis.push(anel)
    } else if (f.geometry.type === "MultiPolygon") {
      for (const poly of f.geometry.coordinates as number[][][][]) for (const anel of poly) aneis.push(anel)
    }
    if (aneis.length) out.push({ sigla, aneis })
  }
  return out
}

function MapaBrasilGeo({ selecionada, onSelecionar }: { selecionada: string | null; onSelecionar: (uf: string) => void }) {
  const [features, setFeatures] = useState<FeatureUf[] | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let ativo = true
    fetch(IBGE_MALHA_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((gj) => {
        if (!ativo) return
        const feats = extrairFeatures(gj)
        if (feats.length >= 27) setFeatures(feats)
        else setErro(true)
      })
      .catch(() => ativo && setErro(true))
    return () => {
      ativo = false
    }
  }, [])

  // projeção equiretangular simples sobre o bounding box do Brasil
  const projetado = useMemo(() => {
    if (!features) return null
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity
    for (const f of features)
      for (const anel of f.aneis)
        for (const [lng, lat] of anel) {
          if (lng < minLng) minLng = lng
          if (lng > maxLng) maxLng = lng
          if (lat < minLat) minLat = lat
          if (lat > maxLat) maxLat = lat
        }
    const LARG = 760
    const escala = LARG / (maxLng - minLng)
    const ALT = (maxLat - minLat) * escala
    const px = (lng: number) => (lng - minLng) * escala
    const py = (lat: number) => (maxLat - lat) * escala

    const estados = features.map((f) => {
      let d = ""
      let sx = 0, sy = 0, n = 0, sMinX = Infinity, sMaxX = -Infinity, sMinY = Infinity, sMaxY = -Infinity
      for (const anel of f.aneis) {
        anel.forEach(([lng, lat], i) => {
          const x = px(lng)
          const y = py(lat)
          d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
          sx += x; sy += y; n++
          if (x < sMinX) sMinX = x
          if (x > sMaxX) sMaxX = x
          if (y < sMinY) sMinY = y
          if (y > sMaxY) sMaxY = y
        })
        d += "Z"
      }
      // rótulo no centro do bbox (média cai fora em formas côncavas)
      return { sigla: f.sigla, d, cx: (sMinX + sMaxX) / 2, cy: (sMinY + sMaxY) / 2, area: (sMaxX - sMinX) * (sMaxY - sMinY), media: [sx / n, sy / n] as [number, number] }
    })
    return { estados, LARG, ALT }
  }, [features])

  if (erro) return <MapaBrasilTiles selecionada={selecionada} onSelecionar={onSelecionar} />
  if (!projetado)
    return (
      <div className="flex w-full max-w-xl flex-col items-center gap-2 py-10">
        <Skeleton className="h-64 w-full max-w-md" />
        <p className="text-[11px] text-muted-foreground">Carregando malha do IBGE…</p>
      </div>
    )

  return (
    <svg viewBox={`0 0 ${projetado.LARG} ${projetado.ALT}`} className="w-full max-w-xl" role="img" aria-label="Mapa do Brasil por estado">
      {projetado.estados.map((e) => {
        const uf = UFS.find((u) => u.uf === e.sigla)
        if (!uf) return null
        const status = statusAtuacao(uf)
        const ativa = selecionada === e.sigla
        return (
          <path
            key={e.sigla}
            d={e.d}
            fill={COR_STATUS[status]}
            stroke={ativa ? "#171717" : "#ffffff"}
            strokeWidth={ativa ? 2.2 : 1}
            strokeDasharray={!ativa && status === "sem_atuacao" ? "4 3" : undefined}
            className="cursor-pointer transition-opacity hover:opacity-80"
            onClick={() => onSelecionar(e.sigla)}
          >
            <title>{`${uf.nome} — ${STATUS_ATUACAO_LABEL[status]} · ${fmt(uf.clientes)} clientes · ${fmtPct(penetracaoUf(uf))} de cobertura`}</title>
          </path>
        )
      })}
      {/* rótulos por cima de todos os estados */}
      {projetado.estados.map((e) => {
        const uf = UFS.find((u) => u.uf === e.sigla)
        if (!uf) return null
        const status = statusAtuacao(uf)
        const pequeno = e.area < 1800
        const clara = status === "sem_atuacao" || status === "iniciando"
        return (
          <g key={`lb-${e.sigla}`} className="pointer-events-none">
            <text
              x={e.cx}
              y={e.cy}
              textAnchor="middle"
              fontSize={pequeno ? 9 : 12}
              fontWeight="700"
              fill={clara ? "#404040" : "#ffffff"}
            >
              {e.sigla}
            </text>
            {!pequeno && uf.clientes > 0 && (
              <text x={e.cx} y={e.cy + 12} textAnchor="middle" fontSize="8.5" fill={clara ? "#525252" : "#ffffffcc"}>
                {fmtCompacto(uf.clientes)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// tile grid map do Brasil (27 UFs) — fallback offline
// ---------------------------------------------------------------------------
function MapaBrasilTiles({ selecionada, onSelecionar }: { selecionada: string | null; onSelecionar: (uf: string) => void }) {
  const CEL = 46
  const GAP = 5
  const cols = Math.max(...UFS.map((u) => u.col)) + 1
  const rows = Math.max(...UFS.map((u) => u.row)) + 1

  return (
    <svg
      viewBox={`0 0 ${cols * (CEL + GAP)} ${rows * (CEL + GAP)}`}
      className="w-full max-w-md"
      role="img"
      aria-label="Mapa do Brasil por estado (blocos)"
    >
      {UFS.map((u) => {
        const status = statusAtuacao(u)
        const x = u.col * (CEL + GAP)
        const y = u.row * (CEL + GAP)
        const ativa = selecionada === u.uf
        return (
          <g
            key={u.uf}
            className="cursor-pointer"
            onClick={() => onSelecionar(u.uf)}
          >
            <rect
              x={x}
              y={y}
              width={CEL}
              height={CEL}
              rx={8}
              fill={COR_STATUS[status]}
              stroke={ativa ? "#171717" : status === "sem_atuacao" ? "#a3a3a3" : "transparent"}
              strokeWidth={ativa ? 2.5 : 1.2}
              strokeDasharray={!ativa && status === "sem_atuacao" ? "4 3" : undefined}
            >
              <title>{`${u.nome} — ${STATUS_ATUACAO_LABEL[status]} · ${fmt(u.clientes)} clientes · ${fmtPct(penetracaoUf(u))} de cobertura`}</title>
            </rect>
            <text
              x={x + CEL / 2}
              y={y + CEL / 2 - 3}
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill={status === "sem_atuacao" ? "#737373" : status === "iniciando" ? "#14532d" : "#ffffff"}
              className="pointer-events-none"
            >
              {u.uf}
            </text>
            <text
              x={x + CEL / 2}
              y={y + CEL / 2 + 11}
              textAnchor="middle"
              fontSize="8.5"
              fill={status === "sem_atuacao" ? "#a3a3a3" : status === "iniciando" ? "#166534" : "#ffffffcc"}
              className="pointer-events-none"
            >
              {u.clientes > 0 ? fmtCompacto(u.clientes) : "—"}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// ---------------------------------------------------------------------------
// painel do estado selecionado
// ---------------------------------------------------------------------------
function PainelEstado({ uf }: { uf: UfDado }) {
  const status = statusAtuacao(uf)
  const pen = penetracaoUf(uf)
  const naoClientes = uf.domiciliosMil * 1000 - uf.clientes

  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <span
          className="flex size-9 items-center justify-center rounded-lg text-xs font-bold text-white"
          style={{ background: COR_STATUS[status] === "#e5e5e5" ? "#a3a3a3" : COR_STATUS[status] }}
        >
          {uf.uf}
        </span>
        <div>
          <p className="text-sm font-semibold">{uf.nome}</p>
          <p className="text-xs text-muted-foreground">
            {uf.regiao} · {uf.distribuidora}
          </p>
        </div>
        <span
          className="ml-auto rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ color: COR_STATUS[status] === "#e5e5e5" ? "#737373" : COR_STATUS[status], borderColor: `${COR_STATUS[status]}66` }}
        >
          {STATUS_ATUACAO_LABEL[status]}
        </span>
      </div>

      {/* clientes vs não clientes */}
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs">
          <span className="font-medium">Clientes vs não clientes</span>
          <span className="tabular-nums text-muted-foreground">{fmtPct(pen)} de cobertura</span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-neutral-100">
          <div className="h-full bg-emerald-600" style={{ width: `${Math.max(pen * 100 * 30, 1.5)}%` }} title={`${fmt(uf.clientes)} clientes`} />
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-muted-foreground">
          <span>
            <span className="mr-1 inline-block size-2 rounded-sm bg-emerald-600" />
            <strong className="text-foreground">{fmt(uf.clientes)}</strong> clientes
          </span>
          <span>
            <span className="mr-1 inline-block size-2 rounded-sm bg-neutral-200" />
            <strong className="text-foreground">{fmt(naoClientes)}</strong> domicílios sem iGreen
          </span>
        </div>
      </div>

      {/* rede */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-neutral-50 px-2.5 py-2">
          <p className="text-[10px] font-medium text-muted-foreground">Leads ativos na rede</p>
          <p className="text-sm font-bold tabular-nums">{fmt(uf.leadsAtivos)}</p>
        </div>
        <div className="rounded-lg bg-neutral-50 px-2.5 py-2">
          <p className="text-[10px] font-medium text-muted-foreground">Licenciados</p>
          <p className="text-sm font-bold tabular-nums">{fmt(uf.licenciados)}</p>
        </div>
      </div>

      {/* ação sugerida */}
      <div className="mt-3 rounded-lg border bg-secondary/30 p-3">
        <p className="text-[11px] font-semibold text-muted-foreground">Atuação sugerida</p>
        <p className="mt-0.5 text-xs leading-relaxed">{ACAO_SUGERIDA[status]}</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// tela
// ---------------------------------------------------------------------------
export function VisaoBrasilView() {
  const [ufSelecionada, setUfSelecionada] = useState<string>("MG")
  const totais = useMemo(totaisBrasil, [])
  const uf = UFS.find((u) => u.uf === ufSelecionada) ?? UFS[0]

  const rankingBase = useMemo(() => [...UFS].sort((a, b) => b.clientes - a.clientes).slice(0, 5), [])
  const rankingOportunidade = useMemo(
    () =>
      [...UFS]
        .filter((u) => statusAtuacao(u) !== "forte")
        .sort((a, b) => b.domiciliosMil * 1000 - b.clientes - (a.domiciliosMil * 1000 - a.clientes))
        .slice(0, 5),
    [],
  )
  const maxBase = rankingBase[0]?.clientes ?? 1

  return (
    <div className="space-y-4">
      {/* KPIs nacionais */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { rotulo: "Clientes iGreen", valor: fmt(totais.clientes), icone: Users, cor: "text-emerald-700" },
          { rotulo: "Domicílios sem iGreen", valor: fmtCompacto(totais.naoClientes), icone: Building2, cor: "text-foreground" },
          { rotulo: "Leads ativos na rede", valor: fmt(totais.leadsAtivos), icone: TrendingUp, cor: "text-foreground" },
          { rotulo: "Licenciados", valor: fmt(totais.licenciados), icone: Users, cor: "text-foreground" },
          { rotulo: "Estados com atuação", valor: `${totais.comAtuacao}/27`, icone: Flag, cor: "text-foreground" },
        ].map((k) => (
          <div key={k.rotulo} className="rounded-lg border bg-background px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">{k.rotulo}</p>
            <p className={cn("flex items-center gap-1.5 text-lg font-bold tabular-nums", k.cor)}>
              <k.icone className="size-4" /> {k.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* mapa */}
        <div className="rounded-lg border bg-background p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">Atuação por estado</h3>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {(["forte", "crescendo", "iniciando", "sem_atuacao"] as const).map((s) => (
                <span key={s} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className="size-2.5 rounded-sm"
                    style={{ background: COR_STATUS[s], border: s === "sem_atuacao" ? "1px dashed #a3a3a3" : undefined }}
                  />
                  {STATUS_ATUACAO_LABEL[s]}
                </span>
              ))}
            </div>
          </div>
          <div className="flex justify-center">
            <MapaBrasilGeo selecionada={ufSelecionada} onSelecionar={setUfSelecionada} />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Clique num estado para o detalhe. Malha oficial IBGE (simplificada) · números = clientes iGreen (mock).
          </p>
        </div>

        {/* painel do estado + rankings */}
        <div className="space-y-4">
          <PainelEstado uf={uf} />

          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-2 text-sm font-semibold">Maiores bases</h3>
            <div className="space-y-1.5">
              {rankingBase.map((u, i) => (
                <button key={u.uf} className="flex w-full items-center gap-2 text-left" onClick={() => setUfSelecionada(u.uf)}>
                  <span className="w-4 text-[11px] tabular-nums text-muted-foreground">{i + 1}º</span>
                  <span className="w-8 text-xs font-bold">{u.uf}</span>
                  <div className="h-2 flex-1 rounded-full bg-neutral-100">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(u.clientes / maxBase) * 100}%` }} />
                  </div>
                  <span className="w-12 text-right text-[11px] tabular-nums text-muted-foreground">{fmtCompacto(u.clientes)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-1 text-sm font-semibold">Maiores oportunidades</h3>
            <p className="mb-2 text-[11px] text-muted-foreground">Mais domicílios sem iGreen fora dos estados fortes.</p>
            <div className="space-y-1.5">
              {rankingOportunidade.map((u, i) => {
                const aberto = u.domiciliosMil * 1000 - u.clientes
                return (
                  <button key={u.uf} className="flex w-full items-center gap-2 text-left" onClick={() => setUfSelecionada(u.uf)}>
                    <span className="w-4 text-[11px] tabular-nums text-muted-foreground">{i + 1}º</span>
                    <span className="w-8 text-xs font-bold">{u.uf}</span>
                    <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{u.nome}</span>
                    <span className="text-[11px] font-semibold tabular-nums text-amber-700">{fmtCompacto(aberto)} abertos</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="pb-2 text-xs text-muted-foreground">
        Visão da empresa (dados agregados nacionais, mock). A operação de rua continua no <strong>Mapa da região</strong> —
        esta tela responde “onde a iGreen deve atuar”, não “onde eu bato porta hoje”.
      </p>
    </div>
  )
}
