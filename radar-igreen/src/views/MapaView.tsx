// Workspace territorial — mapa full-screen com a UI sobreposta.
// Três lentes táticas sobre a mesma base, sem recarregar: Operação · Domínio ·
// Oportunidade. Toggle Ilustração ↔ Mapa real mantido da v2.

import { useEffect, useMemo, useState } from "react"
import { Crosshair, Map as MapIcon, PanelRightClose, PanelRightOpen, Palette, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { sugerirArea } from "@/ai"
import { getMapProvider } from "@/map/adapter"
import { filtrarLeadsTerritorio, kpisDoRecorte } from "@/lib/territorio"
import { useRadar } from "@/store/useRadar"
import { useTerritorio, type Lente } from "@/store/useTerritorio"
import { KpiStrip } from "@/components/territorio/KpiStrip"
import { LegendaLente } from "@/components/territorio/LegendaLente"
import { PainelTerritorio } from "@/components/territorio/PainelTerritorio"
import { MapaIlustracao } from "./MapaIlustracao"
import { MapaReal } from "./MapaReal"

const LENTES: { id: Lente; label: string; pergunta: string }[] = [
  { id: "operacao", label: "Operação", pergunta: "Onde trabalho hoje?" },
  { id: "dominio", label: "Domínio", pergunta: "Quem manda onde?" },
  { id: "oportunidade", label: "Oportunidade", pergunta: "Onde ninguém chegou?" },
]

export function MapaView() {
  const { leads, firstUse, reduceMotion } = useRadar()
  const {
    lente,
    setLente,
    modo,
    setModo,
    filtros,
    viewportBounds,
    painelColapsado,
    setPainelColapsado,
    aplicarSugestao,
  } = useTerritorio()

  const [sugestao, setSugestao] = useState<string | null>(null)
  const [sugestaoVisivel, setSugestaoVisivel] = useState(true)

  useEffect(() => {
    let ativo = true
    sugerirArea(leads, reduceMotion).then((s) => ativo && setSugestao(s))
    return () => {
      ativo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // recorte = filtros aplicados (KPIs e painel do bairro reagem a isso)
  const leadsRecorte = useMemo(
    () => filtrarLeadsTerritorio(firstUse ? [] : leads, filtros, lente),
    [leads, firstUse, filtros, lente],
  )

  // lista = recorte ∩ viewport (no mapa real); no modo ilustração, só o recorte
  const leadsVisiveisNoMapa = useMemo(() => {
    if (modo !== "real" || !viewportBounds) return leadsRecorte
    const [s, w, n, e] = viewportBounds
    return leadsRecorte.filter((l) => l.lat >= s && l.lat <= n && l.lng >= w && l.lng <= e)
  }, [leadsRecorte, viewportBounds, modo])

  const kpis = useMemo(() => kpisDoRecorte(leadsRecorte), [leadsRecorte])
  const bairroSugerido = sugestao?.split(":")[0]?.trim() ?? null

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-neutral-100">
      {/* base cartográfica full-screen */}
      <div className="absolute inset-0 z-0">{modo === "real" ? <MapaReal /> : <MapaIlustracao />}</div>

      {/* UI sobreposta */}
      <div className="pointer-events-none absolute inset-0 z-[1000] flex flex-col gap-2 p-3">
        {/* topo: lentes + modo + KPIs + colapso do painel */}
        <div className="flex flex-wrap items-start gap-2">
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border bg-background/95 px-3 py-2 shadow-md backdrop-blur">
            <div className="leading-tight">
              <p className="text-sm font-semibold">Território</p>
              <p className="text-[10px] text-muted-foreground">Uberlândia · área CEMIG</p>
            </div>
            <div className="flex rounded-md border bg-background p-0.5" role="group" aria-label="Lente tática">
              {LENTES.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLente(l.id)}
                  aria-pressed={lente === l.id}
                  title={l.pergunta}
                  className={cn(
                    "rounded px-2.5 py-1 text-xs font-medium",
                    lente === l.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="flex rounded-md border bg-background p-0.5" role="group" aria-label="Modo do mapa">
              <button
                onClick={() => setModo("ilustracao")}
                aria-pressed={modo === "ilustracao"}
                className={cn(
                  "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium",
                  modo === "ilustracao" ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                <Palette className="size-3.5" /> Ilustração
              </button>
              <button
                onClick={() => setModo("real")}
                aria-pressed={modo === "real"}
                className={cn(
                  "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium",
                  modo === "real" ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                <MapIcon className="size-3.5" /> Real
                <span className="text-[9px] text-muted-foreground">{getMapProvider() === "google" ? "Google" : "OSM"}</span>
              </button>
            </div>
          </div>

          <div className="pointer-events-auto">
            <KpiStrip kpis={kpis} />
          </div>

          <div className="pointer-events-auto ml-auto">
            <Button
              variant="outline"
              size="icon"
              className="size-9 bg-background/95 shadow-md backdrop-blur"
              onClick={() => setPainelColapsado(!painelColapsado)}
              aria-label={painelColapsado ? "Abrir painel" : "Recolher painel"}
            >
              {painelColapsado ? <PanelRightOpen className="size-4" /> : <PanelRightClose className="size-4" />}
            </Button>
          </div>
        </div>

        {/* sugestão do Radar — acionável */}
        {sugestao && sugestaoVisivel && (
          <div className="pointer-events-auto flex w-fit max-w-full items-center gap-2.5 rounded-lg border bg-background/95 px-3 py-2 shadow-md backdrop-blur">
            <Sparkles className="size-4 shrink-0 text-violet-500" />
            <p className="text-sm">
              <span className="font-medium">Sugestão do Radar: </span>
              {sugestao}
            </p>
            {bairroSugerido && (
              <Button size="sm" className="h-7" onClick={() => aplicarSugestao(bairroSugerido)}>
                <Crosshair className="size-3.5" /> Aplicar
              </Button>
            )}
            <button
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setSugestaoVisivel(false)}
              aria-label="Dispensar sugestão"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* corpo: painel lateral direito sobreposto */}
        <div className="flex min-h-0 flex-1 justify-end">
          {!painelColapsado && (
            <div className="pointer-events-auto h-full w-[340px]">
              <PainelTerritorio leadsRecorte={leadsRecorte} leadsVisiveisNoMapa={leadsVisiveisNoMapa} />
            </div>
          )}
        </div>

        {/* legenda sempre visível */}
        <div className="pointer-events-auto w-fit">
          <LegendaLente />
        </div>
      </div>
    </div>
  )
}
