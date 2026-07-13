import { useEffect, useMemo, useRef } from "react"
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import type { Feature, Polygon } from "geojson"
import "leaflet/dist/leaflet.css"
import "leaflet.markercluster"
import "leaflet.markercluster/dist/MarkerCluster.css"
import "leaflet.markercluster/dist/MarkerCluster.Default.css"
import type { Lead, PontoRede } from "@/data/types"
import { STATUS_LABEL } from "@/data/types"
import { contextoDoLead, STATUS_PIN, telefoneParaWhatsApp } from "@/lib/leads"
import { dataAcaoCurta } from "@/components/lead-bits"
import { useRadar } from "@/store/useRadar"
import { useTerritorio } from "@/store/useTerritorio"
import { filtrarLeadsTerritorio } from "@/lib/territorio"
import { BAIRROS_GEO, estadoEfetivo, type BairroAgg } from "@/data/bairros.geo"
import { ESTADO_DOMINIO_COR, opacidadeOportunidade, OPORTUNIDADE_COR } from "@/lib/tokens"
import { CENTRO_UBERLANDIA, urlRota } from "@/map/adapter"

function popupHtml(lead: Lead): string {
  const acao = lead.proximaAcao
    ? `${lead.proximaAcao.tipo === "visita" ? "Visita" : lead.proximaAcao.tipo === "ligacao" ? "Ligação" : "WhatsApp"} · ${dataAcaoCurta(lead.proximaAcao.data)}`
    : "Sem próxima ação"
  const contexto = contextoDoLead(lead)
  return `
    <div style="min-width:200px;font-family:inherit">
      <p style="margin:0;font-weight:600">${lead.nome}</p>
      <p style="margin:2px 0 0;font-size:12px;color:#737373">${lead.bairro} · ${STATUS_LABEL[lead.status]}</p>
      ${contexto !== "—" ? `<p style="margin:4px 0 0;font-size:12px">${contexto}</p>` : ""}
      <p style="margin:4px 0 0;font-size:12px;color:#525252">${acao}</p>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button data-acao="registrar" data-lead="${lead.id}"
          style="flex:1;padding:4px 8px;font-size:12px;border-radius:6px;border:none;background:#171717;color:#fff;cursor:pointer">
          Registrar
        </button>
        <a href="${telefoneParaWhatsApp(lead.telefone)}" target="_blank" rel="noreferrer"
          style="flex:1;padding:4px 8px;font-size:12px;border-radius:6px;border:1px solid #e5e5e5;background:#fff;color:#171717;text-decoration:none;text-align:center">
          WhatsApp
        </a>
        <a href="${urlRota(lead.lat, lead.lng)}" target="_blank" rel="noreferrer"
          style="flex:1;padding:4px 8px;font-size:12px;border-radius:6px;border:1px solid #e5e5e5;background:#fff;color:#171717;text-decoration:none;text-align:center">
          Rota
        </a>
      </div>
    </div>`
}

// ---------------------------------------------------------------------------
// Polígonos de bairro (choropleth) — o estilo muda com a lente, a camada não
// remonta o mapa: só troca de estilo/camada.
// ---------------------------------------------------------------------------
function CamadaPoligonos() {
  const map = useMap()
  const { lente, filtros, bairroSelecionadoId, hoverBairroId, selecionarBairro, setHoverBairro } = useTerritorio()

  useEffect(() => {
    const grupo = L.layerGroup()

    for (const bairro of BAIRROS_GEO) {
      const estilo = estiloPoligono(bairro)
      const feature: Feature<Polygon> = {
        type: "Feature",
        geometry: bairro.poligono as Polygon,
        properties: {},
      }
      const poly = L.geoJSON(feature, { style: estilo })
      poly.on("click", () => selecionarBairro(bairro.id === useTerritorio.getState().bairroSelecionadoId ? null : bairro.id))
      poly.on("mouseover", () => {
        setHoverBairro(bairro.id)
        poly.setStyle({ weight: 3 })
      })
      poly.on("mouseout", () => {
        setHoverBairro(null)
        poly.setStyle({ weight: estilo.weight })
      })
      poly.bindTooltip(bairro.nome, { sticky: true, direction: "top" })
      grupo.addLayer(poly)
    }

    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
    }

    function estiloPoligono(b: BairroAgg): L.PathOptions & { weight: number } {
      const selecionado = b.id === bairroSelecionadoId
      const base = { weight: selecionado ? 3 : 1.5, color: "#525252", dashArray: undefined as string | undefined }

      if (lente === "operacao") {
        // quase neutro: só contorno — protagonismo dos pins
        return { ...base, color: "#737373", fillColor: "#737373", fillOpacity: selecionado ? 0.08 : 0.03 }
      }
      if (lente === "dominio") {
        const estado = estadoEfetivo(b)
        const cor = ESTADO_DOMINIO_COR[estado]
        // filtro de concorrente: bairros sem sinal das marcas filtradas ficam apagados
        const marcasFiltradas = filtros.concorrentes
        const temMarca =
          marcasFiltradas.length === 0 || marcasFiltradas.some((m) => (b.registrosCampo[m] ?? 0) > 0)
        return {
          ...base,
          color: temMarca ? cor : "#d4d4d4",
          dashArray: estado === "pouco_dado" ? "4 4" : undefined,
          fillColor: temMarca ? cor : "#e5e5e5",
          fillOpacity: temMarca ? (selecionado ? 0.4 : 0.22) : 0.06,
        }
      }
      // oportunidade: gradiente de uma cor só por score, top-2 destacados
      const top2 = [...BAIRROS_GEO].sort((x, y) => y.scoreOportunidade - x.scoreOportunidade).slice(0, 2)
      const destaque = top2.some((t) => t.id === b.id)
      return {
        ...base,
        color: destaque ? OPORTUNIDADE_COR : "#737373",
        weight: destaque ? 3 : base.weight,
        dashArray: destaque ? "6 4" : undefined,
        fillColor: OPORTUNIDADE_COR,
        fillOpacity: opacidadeOportunidade(b.scoreOportunidade) * (selecionado ? 1.2 : 1),
      }
    }
    // hoverBairroId não entra nas deps: hover é tratado via setStyle local
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, lente, filtros.concorrentes, bairroSelecionadoId, selecionarBairro, setHoverBairro])

  // acende a borda quando o hover vem da lista/painel
  useEffect(() => {
    // tratado por reconstrução leve acima quando necessário; hover de lista → mapa
    // usa o tooltip do polígono apenas
  }, [hoverBairroId])

  return null
}

// ---------------------------------------------------------------------------
// Pins dos leads — cluster na lente Operação; pontos discretos nas demais.
// Hover na lista acende o pin e vice-versa (sync via useTerritorio).
// ---------------------------------------------------------------------------
function CamadaLeads({ leads, cluster }: { leads: Lead[]; cluster: boolean }) {
  const map = useMap()
  const abrirRegistroRapido = useRadar((s) => s.abrirRegistroRapido)
  const setHoverLead = useTerritorio((s) => s.setHoverLead)
  const hoverLeadId = useTerritorio((s) => s.hoverLeadId)
  const marcadores = useRef<Map<string, L.CircleMarker>>(new Map())

  useEffect(() => {
    const grupo = cluster
      ? L.markerClusterGroup({
          maxClusterRadius: 44,
          showCoverageOnHover: false,
          iconCreateFunction: (c) =>
            L.divIcon({
              html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#171717;color:#fff;font-size:12px;font-weight:600;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)">${c.getChildCount()}</div>`,
              className: "",
              iconSize: [32, 32],
            }),
        })
      : L.layerGroup()

    marcadores.current.clear()
    for (const lead of leads) {
      const marker = L.circleMarker([lead.lat, lead.lng], {
        radius: cluster ? 8 : 5,
        color: "#ffffff",
        weight: 2,
        fillColor: STATUS_PIN[lead.status],
        fillOpacity: cluster ? 1 : 0.85,
      })
      marker.bindPopup(popupHtml(lead), { closeButton: true })
      marker.on("mouseover", () => setHoverLead(lead.id))
      marker.on("mouseout", () => setHoverLead(null))
      marker.on("popupopen", (e) => {
        const el = e.popup.getElement()
        el?.querySelectorAll<HTMLButtonElement>("button[data-acao='registrar']").forEach((btn) => {
          btn.onclick = () => {
            map.closePopup()
            abrirRegistroRapido(btn.dataset.lead)
          }
        })
      })
      marcadores.current.set(lead.id, marker)
      grupo.addLayer(marker)
    }

    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
      marcadores.current.clear()
    }
  }, [leads, cluster, map, abrirRegistroRapido, setHoverLead])

  // hover da lista → pin cresce
  useEffect(() => {
    for (const [id, m] of marcadores.current) {
      const ativo = id === hoverLeadId
      m.setStyle({ radius: ativo ? 12 : cluster ? 8 : 5, weight: ativo ? 3 : 2 })
      if (ativo) m.bringToFront()
    }
  }, [hoverLeadId, cluster])

  return null
}

function CamadaRede({ pontos }: { pontos: PontoRede[] }) {
  const map = useMap()
  useEffect(() => {
    const grupo = L.layerGroup(
      pontos.map((p) =>
        L.circleMarker([p.lat, p.lng], {
          radius: 5,
          color: "#a3a3a3",
          weight: 1.5,
          dashArray: "2 2",
          fillColor: "#d4d4d4",
          fillOpacity: 0.7,
        }).bindTooltip(
          `Endereço já abordado pela rede há ${p.diasAtras === 0 ? "menos de 1 dia" : `${p.diasAtras} dia(s)`}`,
          { direction: "top" },
        ),
      ),
    )
    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
    }
  }, [pontos, map])
  return null
}

function CamadaZonaQuente({ leads }: { leads: Lead[] }) {
  const map = useMap()
  useEffect(() => {
    const porBairro = new Map<string, { lat: number; lng: number; n: number }>()
    for (const l of leads) {
      const b = porBairro.get(l.bairro) ?? { lat: 0, lng: 0, n: 0 }
      b.lat += l.lat
      b.lng += l.lng
      b.n++
      porBairro.set(l.bairro, b)
    }
    const circulos: L.Circle[] = []
    for (const { lat, lng, n } of porBairro.values()) {
      if (n < 3) continue
      circulos.push(
        L.circle([lat / n, lng / n], {
          radius: 350 + n * 55,
          color: "transparent",
          fillColor: "#f59e0b",
          fillOpacity: Math.min(0.28, 0.06 + n * 0.02),
        }),
      )
    }
    const grupo = L.layerGroup(circulos)
    map.addLayer(grupo)
    return () => {
      map.removeLayer(grupo)
    }
  }, [leads, map])
  return null
}

// Sincronização viewport ↔ lista + flyTo (sugestão / busca de bairro)
function SyncMapa() {
  const map = useMap()
  const { setViewportBounds, flyTo } = useTerritorio()

  useMapEvents({
    moveend: () => {
      const b = map.getBounds()
      setViewportBounds([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()])
    },
  })

  useEffect(() => {
    const b = map.getBounds()
    setViewportBounds([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()])
  }, [map, setViewportBounds])

  useEffect(() => {
    if (flyTo) map.flyTo([flyTo.lat, flyTo.lng], flyTo.zoom, { duration: 0.8 })
  }, [flyTo, map])

  return null
}

export function MapaReal() {
  const { leads, pontosRede, firstUse } = useRadar()
  const { lente, filtros, camadaRede, camadaZona } = useTerritorio()

  const meusLeads = useMemo(
    () => filtrarLeadsTerritorio(firstUse ? [] : leads, filtros, lente),
    [leads, firstUse, filtros, lente],
  )
  // zona quente usa o agregado completo (chega cheia mesmo sem leads próprios)
  const baseZona = leads

  return (
    <MapContainer
      center={CENTRO_UBERLANDIA}
      zoom={13}
      zoomControl={false}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CamadaPoligonos />
      {meusLeads.length > 0 && <CamadaLeads leads={meusLeads} cluster={lente === "operacao"} />}
      {lente === "operacao" && camadaRede && <CamadaRede pontos={pontosRede} />}
      {lente === "operacao" && camadaZona && <CamadaZonaQuente leads={baseZona} />}
      <SyncMapa />
    </MapContainer>
  )
}
