// Mapa v2 — proposta de UI (referências: marketplace OOH, fleet, parking).
// Assinatura visual: moldura verde da marca + cartão branco arredondado,
// mapa claro, clusters verdes, coluna direita de seções colapsáveis,
// KPIs sobre o mapa e popup-cartão sincronizado com a lista.

import { useEffect, useMemo, useRef, useState } from "react"
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "leaflet.markercluster"
import "leaflet.markercluster/dist/MarkerCluster.css"
import "leaflet.markercluster/dist/MarkerCluster.Default.css"
import type { Feature, Polygon } from "geojson"
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Route as RouteIcon,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import type { Lead, StatusLead } from "@/data/types"
import { STATUS_LABEL } from "@/data/types"
import { STATUS_PIN, urgenciaDoLead, URGENCIA_LABEL } from "@/lib/leads"
import { BAIRROS_GEO, bairroPorNome } from "@/data/bairros.geo"
import { useRadar } from "@/store/useRadar"
import { CENTRO_UBERLANDIA } from "@/map/adapter"

// paleta da proposta (referência mapa1 — verde da marca)
const V2 = {
  moldura: "#0B3D2E",
  verde: "#14532D",
  verdeAcao: "#166534",
  verdeClaro: "#DCFCE7",
}

const TILE_CLARO = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
const ATTR_CLARO = '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
const TILE_SATELITE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
const ATTR_SATELITE = "Tiles &copy; Esri"

// ---------------------------------------------------------------------------
// helpers de UI
// ---------------------------------------------------------------------------

function DotTag({ cor, children }: { cor: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-700">
      <span className="size-1.5 rounded-full" style={{ background: cor }} />
      {children}
    </span>
  )
}

function ScoreBars({ score }: { score: number }) {
  const cheias = Math.max(1, Math.round((score / 100) * 4))
  return (
    <span className="flex items-center gap-0.5" title={`Prioridade ${score}/100`}>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="h-1.5 w-3 rounded-sm"
          style={{ background: i < cheias ? V2.verdeAcao : "#e5e5e5" }}
        />
      ))}
    </span>
  )
}

function Secao({
  icone: Icone,
  titulo,
  children,
  aberta,
  onToggle,
}: {
  icone: typeof Layers
  titulo: string
  children: React.ReactNode
  aberta: boolean
  onToggle: () => void
}) {
  return (
    <div className="border-b border-neutral-100 last:border-0">
      <button className="flex w-full items-center gap-2.5 px-4 py-3 text-left" onClick={onToggle} aria-expanded={aberta}>
        <Icone className="size-4" style={{ color: V2.verde }} />
        <span className="text-sm font-semibold text-neutral-900">{titulo}</span>
        <span className="ml-auto flex size-5 items-center justify-center rounded border border-neutral-200 text-neutral-500">
          {aberta ? <Minus className="size-3" /> : <Plus className="size-3" />}
        </span>
      </button>
      {aberta && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// camadas do mapa
// ---------------------------------------------------------------------------

function pinIcon(lead: Lead, ativo: boolean): L.DivIcon {
  const tamanho = ativo ? 28 : 22
  return L.divIcon({
    className: "",
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
    html: `<div style="width:${tamanho}px;height:${tamanho}px;border-radius:50%;background:#fff;border:2.5px solid ${V2.verde};display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.25)${ativo ? `,0 0 0 5px ${V2.verdeAcao}33` : ""}">
      <div style="width:${ativo ? 12 : 10}px;height:${ativo ? 12 : 10}px;border-radius:50%;background:${STATUS_PIN[lead.status]}"></div>
    </div>`,
  })
}

interface CamadaLeadsProps {
  leads: Lead[]
  selecionadoId: string | null
  selecaoSeq: number
  hoverId: string | null
  onSelecionar: (id: string | null) => void
  onRegistrar: (id: string) => void
  onAddRota: (id: string) => void
  rotaIds: string[]
}

function popupCard(lead: Lead, naRota: boolean): string {
  const urg = urgenciaDoLead(lead)
  return `
  <div style="width:236px;font-family:inherit">
    <div style="display:flex;align-items:center;gap:6px">
      <p style="margin:0;font-weight:700;font-size:14px;color:#171717">${lead.nome}</p>
      <span style="margin-left:auto;display:inline-flex;align-items:center;gap:5px;background:#f5f5f5;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:600;color:#404040">
        <span style="width:6px;height:6px;border-radius:50%;background:${STATUS_PIN[lead.status]}"></span>${STATUS_LABEL[lead.status]}
      </span>
    </div>
    <p style="margin:3px 0 0;font-size:11px;color:#737373">📍 ${lead.endereco ?? lead.bairro}${lead.endereco ? ` · ${lead.bairro}` : ""}</p>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">
      <span style="background:#f5f5f5;border-radius:999px;padding:2px 8px;font-size:10px;color:#404040">${URGENCIA_LABEL[urg]}</span>
      ${lead.winBack ? '<span style="background:#f3e8ff;border-radius:999px;padding:2px 8px;font-size:10px;color:#7c3aed">Win-back</span>' : ""}
      ${lead.concorrente ? `<span style="background:#f5f5f5;border-radius:999px;padding:2px 8px;font-size:10px;color:#404040">${lead.concorrente}</span>` : ""}
    </div>
    <div style="display:flex;gap:6px;margin-top:10px">
      <button data-acao="registrar" data-lead="${lead.id}"
        style="flex:1;padding:7px 8px;font-size:12px;font-weight:600;border-radius:999px;border:none;background:${V2.verde};color:#fff;cursor:pointer">
        Registrar
      </button>
      <button data-acao="rota" data-lead="${lead.id}"
        style="flex:1;padding:7px 8px;font-size:12px;font-weight:600;border-radius:999px;border:1.5px solid ${naRota ? "#d4d4d4" : V2.verde};background:#fff;color:${naRota ? "#a3a3a3" : V2.verde};cursor:pointer">
        ${naRota ? "Na rota ✓" : "+ Rota"}
      </button>
    </div>
  </div>`
}

function CamadaLeadsV2({ leads, selecionadoId, selecaoSeq, hoverId, onSelecionar, onRegistrar, onAddRota, rotaIds }: CamadaLeadsProps) {
  const map = useMap()
  const marcadores = useRef<Map<string, L.Marker>>(new Map())
  const grupoRef = useRef<L.MarkerClusterGroup | null>(null)

  // callbacks e estado voláteis em refs para a camada não remontar a cada render
  const acoes = useRef({ onSelecionar, onRegistrar, onAddRota, rotaIds })
  acoes.current = { onSelecionar, onRegistrar, onAddRota, rotaIds }

  useEffect(() => {
    const grupo = L.markerClusterGroup({
      maxClusterRadius: 46,
      showCoverageOnHover: false,
      iconCreateFunction: (c) =>
        L.divIcon({
          html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#fff;border:3px solid ${V2.verde};color:${V2.verde};font-size:13px;font-weight:700;box-shadow:0 0 0 5px ${V2.verdeAcao}26,0 1px 4px rgba(0,0,0,.2)">${c.getChildCount()}</div>`,
          className: "",
          iconSize: [36, 36],
        }),
    })
    grupoRef.current = grupo

    marcadores.current.clear()
    for (const lead of leads) {
      const marker = L.marker([lead.lat, lead.lng], { icon: pinIcon(lead, false) })
      marker.bindPopup("", { closeButton: true, className: "popup-v2", offset: [0, -6] })
      marker.bindTooltip(lead.nome, { direction: "top", offset: [0, -14] })
      marker.on("click", () => acoes.current.onSelecionar(lead.id))
      marker.on("popupopen", (e) => {
        // conteúdo calculado na abertura (estado da rota sempre atual)
        e.popup.setContent(popupCard(lead, acoes.current.rotaIds.includes(lead.id)))
        const el = e.popup.getElement()
        el?.querySelectorAll<HTMLButtonElement>("button[data-acao]").forEach((btn) => {
          btn.onclick = () => {
            map.closePopup()
            if (btn.dataset.acao === "registrar") acoes.current.onRegistrar(btn.dataset.lead!)
            else acoes.current.onAddRota(btn.dataset.lead!)
          }
        })
      })
      marcadores.current.set(lead.id, marker)
      grupo.addLayer(marker)
    }

    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
      grupoRef.current = null
      marcadores.current.clear()
    }
  }, [leads, map])

  // hover na lista / seleção → pin destacado
  useEffect(() => {
    for (const [id, m] of marcadores.current) {
      const lead = leads.find((l) => l.id === id)
      if (lead) m.setIcon(pinIcon(lead, id === hoverId || id === selecionadoId))
    }
  }, [hoverId, selecionadoId, leads])

  // seleção externa (clique na lista) → descluster + abre popup
  useEffect(() => {
    if (!selecionadoId) return
    const m = marcadores.current.get(selecionadoId)
    const grupo = grupoRef.current
    if (m && grupo) {
      grupo.zoomToShowLayer(m, () => m.openPopup())
    }
    // selecaoSeq permite re-selecionar o mesmo lead
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionadoId, selecaoSeq])

  return null
}

// zona de interesse: bairro mais quente com preenchimento verde suave (ref. mapa1)
function CamadaZonaVerde({ leads }: { leads: Lead[] }) {
  const map = useMap()
  useEffect(() => {
    const contagem = new Map<string, number>()
    for (const l of leads) if (l.status === "retorno") contagem.set(l.bairro, (contagem.get(l.bairro) ?? 0) + 1)
    let quente: string | null = null
    let max = 0
    for (const [b, n] of contagem) if (n > max) ((max = n), (quente = b))
    const agg = quente ? bairroPorNome(quente) : null
    if (!agg) return
    const feature: Feature<Polygon> = { type: "Feature", geometry: agg.poligono as Polygon, properties: {} }
    const camada = L.geoJSON(feature, {
      style: { color: V2.verdeAcao, weight: 1.5, opacity: 0.5, fillColor: V2.verdeAcao, fillOpacity: 0.12 },
      interactive: false,
    })
    map.addLayer(camada)
    return () => {
      map.removeLayer(camada)
    }
  }, [leads, map])
  return null
}

function CamadaRedeV2({ visivel }: { visivel: boolean }) {
  const map = useMap()
  const pontos = useRadar((s) => s.pontosRede)
  useEffect(() => {
    if (!visivel) return
    const grupo = L.layerGroup(
      pontos.map((p) =>
        L.circleMarker([p.lat, p.lng], {
          radius: 4.5,
          color: "#a3a3a3",
          weight: 1.5,
          dashArray: "2 2",
          fillColor: "#e5e5e5",
          fillOpacity: 0.8,
        }).bindTooltip(`Abordado pela rede há ${p.diasAtras || "<1"} dia(s)`, { direction: "top" }),
      ),
    )
    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
    }
  }, [visivel, pontos, map])
  return null
}

function ControlesMapa({ onViewport }: { onViewport: (b: [number, number, number, number]) => void }) {
  const map = useMap()
  useMapEvents({
    moveend: () => {
      const b = map.getBounds()
      onViewport([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()])
    },
  })
  useEffect(() => {
    const b = map.getBounds()
    onViewport([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()])
  }, [map, onViewport])
  return null
}

// ponte para controlar o mapa de fora do MapContainer
function RefDoMapa({ mapRef }: { mapRef: React.MutableRefObject<L.Map | null> }) {
  const map = useMap()
  useEffect(() => {
    mapRef.current = map
  }, [map, mapRef])
  return null
}

// ---------------------------------------------------------------------------
// tela
// ---------------------------------------------------------------------------

export function MapaV2() {
  const { leads, firstUse, abrirRegistroRapido, abrirDetalhe } = useRadar()
  const mapRef = useRef<L.Map | null>(null)
  const cartaoRef = useRef<HTMLDivElement | null>(null)

  const [satelite, setSatelite] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [painelVisivel, setPainelVisivel] = useState(true)
  const [busca, setBusca] = useState("")
  const [statusVisiveis, setStatusVisiveis] = useState<StatusLead[]>(["novo", "em_conversa", "retorno", "fechado", "negativa"])
  const [verRede, setVerRede] = useState(true)
  const [verZona, setVerZona] = useState(true)
  const [selecao, setSelecao] = useState<{ id: string; seq: number } | null>(null)
  const selecionadoId = selecao?.id ?? null
  const selecionar = (id: string | null) => setSelecao(id ? { id, seq: (selecao?.seq ?? 0) + 1 } : null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [rotaIds, setRotaIds] = useState<string[]>([])
  const [viewport, setViewport] = useState<[number, number, number, number] | null>(null)
  const [secoes, setSecoes] = useState({ porPerto: true, camadas: true, rota: true, sugestao: true })

  const base = firstUse ? [] : leads
  const leadsMapa = useMemo(() => base.filter((l) => statusVisiveis.includes(l.status)), [base, statusVisiveis])

  const porPerto = useMemo(() => {
    let lista = leadsMapa
    if (viewport) {
      const [s, w, n, e] = viewport
      lista = lista.filter((l) => l.lat >= s && l.lat <= n && l.lng >= w && l.lng <= e)
    }
    return [...lista].sort((a, b) => b.score - a.score).slice(0, 12)
  }, [leadsMapa, viewport])

  const kpis = useMemo(() => {
    const ativos = base.filter((l) => ["novo", "em_conversa", "retorno"].includes(l.status)).length
    const hoje = base.filter((l) => ["hoje", "atrasada"].includes(urgenciaDoLead(l))).length
    return { total: base.length, ativos, hoje }
  }, [base])

  const rotaLeads = useMemo(() => rotaIds.map((id) => base.find((l) => l.id === id)).filter(Boolean) as Lead[], [rotaIds, base])

  const bairroSugerido = useMemo(() => {
    const contagem = new Map<string, number>()
    for (const l of base) if (l.status === "retorno") contagem.set(l.bairro, (contagem.get(l.bairro) ?? 0) + 1)
    let melhor = "Santa Mônica"
    let max = 0
    for (const [b, n] of contagem) if (n > max) ((max = n), (melhor = b))
    return { nome: melhor, retornos: max }
  }, [base])

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFs)
    return () => document.removeEventListener("fullscreenchange", onFs)
  }, [])

  function alternarFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void cartaoRef.current?.requestFullscreen()
  }

  function irBusca() {
    const q = busca.trim().toLowerCase()
    if (!q) return
    const lead = base.find((l) => l.nome.toLowerCase().includes(q))
    if (lead) {
      selecionar(lead.id)
      return
    }
    const bairro = BAIRROS_GEO.find((b) => b.nome.toLowerCase().includes(q))
    if (bairro) mapRef.current?.flyTo(bairro.centro, 14, { duration: 0.8 })
  }

  function toggleStatus(s: StatusLead) {
    setStatusVisiveis((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))
  }

  function addRota(id: string) {
    setRotaIds((r) => (r.includes(id) ? r : [...r, id]))
  }

  function urlRotaDia(): string {
    if (rotaLeads.length === 0) return "#"
    const destino = rotaLeads[rotaLeads.length - 1]
    const paradas = rotaLeads.slice(0, -1).map((l) => `${l.lat},${l.lng}`).join("|")
    return `https://www.google.com/maps/dir/?api=1&destination=${destino.lat},${destino.lng}${paradas ? `&waypoints=${encodeURIComponent(paradas)}` : ""}&travelmode=driving`
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full p-4" style={{ background: V2.moldura }}>
      <div ref={cartaoRef} className="relative h-full w-full overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* mapa */}
        <div className="absolute inset-0 z-0">
          <MapContainer center={CENTRO_UBERLANDIA} zoom={13} zoomControl={false} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
            <TileLayer key={satelite ? "sat" : "claro"} url={satelite ? TILE_SATELITE : TILE_CLARO} attribution={satelite ? ATTR_SATELITE : ATTR_CLARO} />
            {verZona && !satelite && <CamadaZonaVerde leads={base} />}
            <CamadaRedeV2 visivel={verRede} />
            <CamadaLeadsV2
              leads={leadsMapa}
              selecionadoId={selecionadoId}
              selecaoSeq={selecao?.seq ?? 0}
              hoverId={hoverId}
              onSelecionar={selecionar}
              onRegistrar={(id) => abrirRegistroRapido(id)}
              onAddRota={addRota}
              rotaIds={rotaIds}
            />
            <ControlesMapa onViewport={setViewport} />
            <RefDoMapa mapRef={mapRef} />
          </MapContainer>
        </div>

        {/* controles topo-esquerda: fullscreen + mapa/satélite */}
        <div className="absolute left-4 top-4 z-[1000] flex items-center gap-2">
          <button
            onClick={alternarFullscreen}
            className="flex size-9 items-center justify-center rounded-lg bg-white shadow-md ring-1 ring-black/5 hover:bg-neutral-50"
            aria-label={fullscreen ? "Sair de tela cheia" : "Tela cheia"}
          >
            {fullscreen ? <Minimize2 className="size-4 text-neutral-700" /> : <Maximize2 className="size-4 text-neutral-700" />}
          </button>
          <div className="flex rounded-lg bg-white p-0.5 shadow-md ring-1 ring-black/5">
            <button
              onClick={() => setSatelite(false)}
              className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", !satelite ? "bg-neutral-900 text-white" : "text-neutral-600")}
            >
              Mapa
            </button>
            <button
              onClick={() => setSatelite(true)}
              className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", satelite ? "bg-neutral-900 text-white" : "text-neutral-600")}
            >
              Satélite
            </button>
          </div>
        </div>

        {/* KPIs sobre o mapa (ref. mapa2) */}
        <div className="absolute bottom-4 left-4 z-[1000] flex items-center gap-5 rounded-xl bg-white px-4 py-2.5 shadow-md ring-1 ring-black/5">
          <div>
            <p className="text-[10px] font-medium text-neutral-500">Leads</p>
            <p className="text-lg font-bold leading-tight text-neutral-900">{kpis.total}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-7 w-1 rounded-full" style={{ background: V2.verdeAcao }} />
            <div>
              <p className="text-[10px] font-medium text-neutral-500">Ativos</p>
              <p className="text-lg font-bold leading-tight text-neutral-900">{kpis.ativos}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-7 w-1 rounded-full bg-amber-500" />
            <div>
              <p className="text-[10px] font-medium text-neutral-500">Hoje</p>
              <p className="text-lg font-bold leading-tight text-neutral-900">{kpis.hoje}</p>
            </div>
          </div>
        </div>

        {/* zoom + localizar (ref. mapa2) */}
        <div className="absolute bottom-4 right-4 z-[1000] flex flex-col gap-1.5">
          <button onClick={() => mapRef.current?.zoomIn()} className="flex size-9 items-center justify-center rounded-lg bg-white shadow-md ring-1 ring-black/5 hover:bg-neutral-50" aria-label="Aproximar">
            <Plus className="size-4 text-neutral-700" />
          </button>
          <button onClick={() => mapRef.current?.zoomOut()} className="flex size-9 items-center justify-center rounded-lg bg-white shadow-md ring-1 ring-black/5 hover:bg-neutral-50" aria-label="Afastar">
            <Minus className="size-4 text-neutral-700" />
          </button>
          <button
            onClick={() => mapRef.current?.flyTo(CENTRO_UBERLANDIA, 13, { duration: 0.6 })}
            className="flex size-9 items-center justify-center rounded-lg bg-white shadow-md ring-1 ring-black/5 hover:bg-neutral-50"
            aria-label="Centralizar"
          >
            <Crosshair className="size-4 text-neutral-700" />
          </button>
        </div>

        {/* aba de ocultar painel (ref. mapa1 "Hide") */}
        <button
          onClick={() => setPainelVisivel(!painelVisivel)}
          className="absolute top-4 z-[1001] flex h-9 items-center gap-1 rounded-lg bg-white px-2 text-xs font-semibold text-neutral-600 shadow-md ring-1 ring-black/5 hover:bg-neutral-50"
          style={{ right: painelVisivel ? 356 : 16 }}
          aria-label={painelVisivel ? "Ocultar painel" : "Mostrar painel"}
        >
          {painelVisivel ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          {painelVisivel ? "Ocultar" : "Painel"}
        </button>

        {/* painel direito (ref. mapa1) */}
        {painelVisivel && (
          <div className="absolute bottom-4 right-4 top-4 z-[1000] flex w-[332px] flex-col gap-3">
            {/* busca */}
            <div className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-md ring-1 ring-black/5">
              <Search className="ml-1.5 size-4 shrink-0 text-neutral-400" />
              <input
                className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-neutral-400"
                placeholder="Lead, bairro ou endereço…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && irBusca()}
              />
              <button
                onClick={irBusca}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                style={{ background: V2.verde }}
              >
                Ir
              </button>
            </div>

            {/* seções */}
            <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-white shadow-md ring-1 ring-black/5">
              <Secao
                icone={ListChecks}
                titulo={`Leads por perto (${porPerto.length})`}
                aberta={secoes.porPerto}
                onToggle={() => setSecoes((s) => ({ ...s, porPerto: !s.porPerto }))}
              >
                <div className="space-y-2">
                  {porPerto.length === 0 && (
                    <p className="py-2 text-xs text-neutral-500">Nenhum lead na área visível — afaste o zoom.</p>
                  )}
                  {porPerto.map((l) => (
                    <button
                      key={l.id}
                      onMouseEnter={() => setHoverId(l.id)}
                      onMouseLeave={() => setHoverId(null)}
                      onClick={() => selecionar(l.id)}
                      onDoubleClick={() => abrirDetalhe(l.id)}
                      className={cn(
                        "w-full rounded-lg border p-2.5 text-left transition-colors",
                        selecionadoId === l.id ? "border-2" : "border-neutral-200 hover:border-neutral-300",
                      )}
                      style={selecionadoId === l.id ? { borderColor: V2.verdeAcao } : undefined}
                    >
                      <div className="flex items-center gap-2">
                        <ScoreBars score={l.score} />
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                          {URGENCIA_LABEL[urgenciaDoLead(l)]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-neutral-900">{l.nome}</p>
                      <p className="text-[11px] text-neutral-500">📍 {l.endereco ?? l.bairro}{l.endereco ? ` · ${l.bairro}` : ""}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <DotTag cor={STATUS_PIN[l.status]}>{STATUS_LABEL[l.status]}</DotTag>
                        {l.winBack && <DotTag cor="#7c3aed">Win-back</DotTag>}
                        {l.concorrente && <DotTag cor="#737373">{l.concorrente}</DotTag>}
                      </div>
                    </button>
                  ))}
                </div>
              </Secao>

              <Secao
                icone={Layers}
                titulo="Camadas"
                aberta={secoes.camadas}
                onToggle={() => setSecoes((s) => ({ ...s, camadas: !s.camadas }))}
              >
                <div className="grid grid-cols-2 gap-x-2 gap-y-2">
                  {(Object.keys(STATUS_LABEL) as StatusLead[]).map((s) => (
                    <label key={s} className="flex cursor-pointer items-center gap-2">
                      <Checkbox
                        checked={statusVisiveis.includes(s)}
                        onCheckedChange={() => toggleStatus(s)}
                        className="data-[state=checked]:border-transparent"
                        style={statusVisiveis.includes(s) ? { background: V2.verde } : undefined}
                      />
                      <span className="flex items-center gap-1.5 text-xs text-neutral-700">
                        <span className="size-2 rounded-full" style={{ background: STATUS_PIN[s] }} />
                        {STATUS_LABEL[s]}
                      </span>
                    </label>
                  ))}
                  <label className="flex cursor-pointer items-center gap-2">
                    <Checkbox
                      checked={verRede}
                      onCheckedChange={(v) => setVerRede(Boolean(v))}
                      style={verRede ? { background: V2.verde } : undefined}
                    />
                    <span className="text-xs text-neutral-700">Rede (30 dias)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <Checkbox
                      checked={verZona}
                      onCheckedChange={(v) => setVerZona(Boolean(v))}
                      style={verZona ? { background: V2.verde } : undefined}
                    />
                    <span className="text-xs text-neutral-700">Zona quente</span>
                  </label>
                </div>
                <p className="mt-2 text-[10px] text-neutral-400">Pontos da rede são anônimos — proteção, não vigilância.</p>
              </Secao>

              <Secao
                icone={RouteIcon}
                titulo={`Rota do dia (${rotaLeads.length})`}
                aberta={secoes.rota}
                onToggle={() => setSecoes((s) => ({ ...s, rota: !s.rota }))}
              >
                {rotaLeads.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    Clique num pin e use <strong>+ Rota</strong> para montar as paradas de hoje.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {rotaLeads.map((l, i) => (
                      <div key={l.id} className="flex items-center gap-2 border-b border-neutral-100 pb-2 last:border-0">
                        <span
                          className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{ background: V2.verde }}
                        >
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-neutral-900">{l.nome}</p>
                          <p className="text-[10px] text-neutral-500">{l.bairro}</p>
                        </div>
                        <button
                          onClick={() => setRotaIds((r) => r.filter((id) => id !== l.id))}
                          className="text-neutral-400 hover:text-red-600"
                          aria-label={`Remover ${l.nome} da rota`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                    <a
                      href={urlRotaDia()}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full rounded-full py-2 text-center text-xs font-semibold text-white"
                      style={{ background: V2.verde }}
                    >
                      Traçar rota ({rotaLeads.length} parada{rotaLeads.length > 1 ? "s" : ""})
                    </a>
                  </div>
                )}
              </Secao>

              <Secao
                icone={Sparkles}
                titulo="Sugestão do Radar"
                aberta={secoes.sugestao}
                onToggle={() => setSecoes((s) => ({ ...s, sugestao: !s.sugestao }))}
              >
                <p className="text-sm font-bold leading-snug" style={{ color: V2.verdeAcao }}>
                  {bairroSugerido.nome} tem {bairroSugerido.retornos} retornos agendados — comece o dia por lá.
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">Leitura agregada do seu registro + rede. Nunca identifica clientes.</p>
                <button
                  onClick={() => {
                    const b = bairroPorNome(bairroSugerido.nome)
                    if (b) mapRef.current?.flyTo(b.centro, 14, { duration: 0.8 })
                  }}
                  className="mt-2 text-xs font-semibold underline-offset-2 hover:underline"
                  style={{ color: V2.verdeAcao }}
                >
                  Centralizar no bairro
                </button>
              </Secao>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
