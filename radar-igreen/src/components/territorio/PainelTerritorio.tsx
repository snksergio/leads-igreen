// Painel lateral do workspace territorial — sobreposto ao mapa (colapsável):
// busca de bairro · filtros por lente · painel do bairro · leads no recorte.

import { useMemo, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Filter,
  MapPin,
  Mic,
  Route,
  Search,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Concorrente, Lead, MotivoNegativa, Origem, StatusLead } from "@/data/types"
import { CONCORRENTES, MOTIVO_LABEL, MOTIVOS, ORIGEM_LABEL, STATUS_LABEL } from "@/data/types"
import { STATUS_PIN, URGENCIA_LABEL, type Urgencia } from "@/lib/leads"
import { BAIRROS_GEO, bairroPorId, estadoEfetivo, PISO_SINAIS, totalCampo, totalSinais } from "@/data/bairros.geo"
import { ESTADO_DOMINIO_COR, ESTADO_DOMINIO_LABEL, IGREEN_COR, MARCA_COR } from "@/lib/tokens"
import { contarFiltrosTerritorio } from "@/lib/territorio"
import { urlRota } from "@/map/adapter"
import { useRadar } from "@/store/useRadar"
import { useTerritorio, type Periodo, type TipoSinal } from "@/store/useTerritorio"
import { ProximaAcaoChip } from "@/components/lead-bits"

function Chip({
  ativo,
  onClick,
  children,
  cor,
}: {
  ativo: boolean
  onClick: () => void
  children: React.ReactNode
  cor?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
        ativo ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary/60",
      )}
    >
      {cor && <span className="size-2 rounded-full" style={{ background: cor }} />}
      {children}
    </button>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{titulo}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Filtros — comuns + específicos da lente; contagem ao vivo + limpar tudo
// ---------------------------------------------------------------------------
function Filtros({ nRecorte }: { nRecorte: number }) {
  const { lente, filtros, setFiltros, limparFiltros } = useTerritorio()
  const [aberto, setAberto] = useState(false)
  const nAtivos = contarFiltrosTerritorio(filtros, lente)

  function toggle<T>(lista: T[], item: T): T[] {
    return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]
  }

  return (
    <div className="rounded-lg border bg-background">
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
      >
        <Filter className="size-3.5 text-muted-foreground" />
        <span className="text-sm font-medium">Filtros</span>
        {nAtivos > 0 && (
          <Badge className="size-4 justify-center rounded-full p-0 text-[10px]">{nAtivos}</Badge>
        )}
        <span className="ml-auto text-[11px] text-muted-foreground">{nRecorte} leads no recorte</span>
        {aberto ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
      </button>

      {aberto && (
        <div className="space-y-3 border-t px-3 py-3">
          <Secao titulo="Bairro">
            {BAIRROS_GEO.map((b) => (
              <Chip
                key={b.id}
                ativo={filtros.bairros.includes(b.nome)}
                onClick={() => setFiltros({ bairros: toggle(filtros.bairros, b.nome) })}
              >
                {b.nome}
              </Chip>
            ))}
          </Secao>

          <Secao titulo="Período">
            {(["30d", "90d", "tudo"] as Periodo[]).map((p) => (
              <Chip key={p} ativo={filtros.periodo === p} onClick={() => setFiltros({ periodo: p })}>
                {p === "tudo" ? "Tudo" : p}
              </Chip>
            ))}
          </Secao>

          <Secao titulo="Status">
            {(Object.keys(STATUS_LABEL) as StatusLead[]).map((s) => (
              <Chip
                key={s}
                ativo={filtros.status.includes(s)}
                cor={STATUS_PIN[s]}
                onClick={() => setFiltros({ status: toggle(filtros.status, s) })}
              >
                {STATUS_LABEL[s]}
              </Chip>
            ))}
          </Secao>

          {lente === "dominio" && (
            <>
              <Secao titulo="Concorrente">
                {CONCORRENTES.map((c) => (
                  <Chip
                    key={c}
                    ativo={filtros.concorrentes.includes(c)}
                    cor={MARCA_COR[c]}
                    onClick={() => setFiltros({ concorrentes: toggle(filtros.concorrentes, c as Concorrente) })}
                  >
                    {c}
                  </Chip>
                ))}
              </Secao>
              <Secao titulo="Tipo de sinal">
                {(
                  [
                    ["negativa_marca", "Negativa com marca"],
                    ["winback", "Win-back"],
                    ["fechado_igreen", "Fechado iGreen"],
                  ] as [TipoSinal, string][]
                ).map(([t, label]) => (
                  <Chip
                    key={t}
                    ativo={filtros.tiposSinal.includes(t)}
                    onClick={() => setFiltros({ tiposSinal: toggle(filtros.tiposSinal, t) })}
                  >
                    {label}
                  </Chip>
                ))}
              </Secao>
            </>
          )}

          {lente === "operacao" && (
            <>
              <Secao titulo="Urgência da próxima ação">
                {(Object.keys(URGENCIA_LABEL) as Urgencia[]).map((u) => (
                  <Chip
                    key={u}
                    ativo={filtros.urgencias.includes(u)}
                    onClick={() => setFiltros({ urgencias: toggle(filtros.urgencias, u) })}
                  >
                    {URGENCIA_LABEL[u]}
                  </Chip>
                ))}
              </Secao>
              <Secao titulo="Motivo da negativa">
                {MOTIVOS.map((m) => (
                  <Chip
                    key={m}
                    ativo={filtros.motivos.includes(m as MotivoNegativa)}
                    onClick={() => setFiltros({ motivos: toggle(filtros.motivos, m as MotivoNegativa) })}
                  >
                    {MOTIVO_LABEL[m]}
                  </Chip>
                ))}
              </Secao>
              <Secao titulo="Origem">
                {(Object.keys(ORIGEM_LABEL) as Origem[]).map((o) => (
                  <Chip
                    key={o}
                    ativo={filtros.origens.includes(o)}
                    onClick={() => setFiltros({ origens: toggle(filtros.origens, o) })}
                  >
                    {ORIGEM_LABEL[o]}
                  </Chip>
                ))}
              </Secao>
            </>
          )}

          {nAtivos > 0 && (
            <Button variant="ghost" size="sm" className="h-7 w-full text-muted-foreground" onClick={limparFiltros}>
              <X className="size-3.5" /> Limpar tudo
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Painel do bairro — composição de sinais, atividade, selos de fonte, ações
// ---------------------------------------------------------------------------
function PainelBairro({ leadsRecorte }: { leadsRecorte: Lead[] }) {
  const { lente, bairroSelecionadoId, selecionarBairro, setFiltros, filtros } = useTerritorio()
  const abrirRegistroRapido = useRadar((s) => s.abrirRegistroRapido)
  const bairro = bairroPorId(bairroSelecionadoId)
  if (!bairro) return null

  const estado = estadoEfetivo(bairro)
  const sinais = totalSinais(bairro)
  const campo = totalCampo(bairro)
  const marcas = (Object.entries(bairro.registrosCampo) as [Concorrente, number][]).filter(([, n]) => n > 0)
  const maxAtividade = Math.max(1, ...bairro.atividade8Semanas)
  const leadsDoBairro = leadsRecorte.filter((l) => l.bairro === bairro.nome)
  const retornosHoje = leadsDoBairro.filter((l) => l.proximaAcao && new Date(l.proximaAcao.data) <= new Date()).length

  function resumoLente(): string {
    if (lente === "oportunidade")
      return `Score ${bairro!.scoreOportunidade}/100 — ~${bairro!.ucsProxy.toLocaleString("pt-BR")} UCs, cobertura de registros ${campo < PISO_SINAIS ? "baixa" : "moderada"}.`
    if (lente === "operacao") return `${leadsDoBairro.length} leads no recorte · ${retornosHoje} com ação para hoje.`
    // domínio
    if (estado === "pouco_dado")
      return `Pouco dado (${sinais} sinais, piso ${PISO_SINAIS}) — nenhuma leitura de domínio é afirmada.`
    const pct = (n: number) => Math.round((n / sinais) * 100)
    if (estado === "dominio_igreen") return `Domínio iGreen — ${pct(bairro!.clientesIgreen)}% dos sinais.`
    const lider = bairro!.marcaLider
    const pctLider = lider ? pct(bairro!.registrosCampo[lider] ?? 0) : 0
    if (estado === "disputa") return `Disputa — ${lider} ${pctLider}% × iGreen ${pct(bairro!.clientesIgreen)}% dos sinais.`
    return `Domínio ${lider} — ${pctLider}% dos sinais.`
  }

  return (
    <div className="rounded-lg border bg-background">
      <div className="flex items-start gap-2 px-3 pt-3">
        <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">{bairro.nome}</p>
            <Badge
              variant="outline"
              className="text-[10px]"
              style={{ color: ESTADO_DOMINIO_COR[estado], borderColor: `${ESTADO_DOMINIO_COR[estado]}55` }}
            >
              {ESTADO_DOMINIO_LABEL[estado]}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{resumoLente()}</p>
        </div>
        <button
          className="text-muted-foreground hover:text-foreground"
          onClick={() => selecionarBairro(null)}
          aria-label="Fechar painel do bairro"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-3 px-3 py-3">
        {/* Composição de sinais: barra empilhada por marca + clientes iGreen */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Composição de sinais</p>
          {sinais > 0 ? (
            <>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
                {marcas.map(([m, n]) => (
                  <div key={m} style={{ width: `${(n / sinais) * 100}%`, background: MARCA_COR[m] }} title={`${m}: ${n}`} />
                ))}
                <div
                  style={{ width: `${(bairro.clientesIgreen / sinais) * 100}%`, background: IGREEN_COR }}
                  title={`iGreen: ${bairro.clientesIgreen}`}
                />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                {marcas.map(([m, n]) => (
                  <span key={m} className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <span className="size-2 rounded-full" style={{ background: MARCA_COR[m] }} />
                    {m} · {n}
                  </span>
                ))}
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <span className="size-2 rounded-full" style={{ background: IGREEN_COR }} />
                  iGreen · {bairro.clientesIgreen}
                </span>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Nenhum sinal registrado ainda.</p>
          )}
        </div>

        {/* Atividade: 8 semanas */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Abordagens · 8 semanas</p>
          <div className="flex h-10 items-end gap-1">
            {bairro.atividade8Semanas.map((n, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-neutral-300"
                style={{ height: `${Math.max(8, (n / maxAtividade) * 100)}%` }}
                title={`semana ${i + 1}: ${n}`}
              />
            ))}
          </div>
        </div>

        {/* Selos de fonte e volume — sempre */}
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="text-[10px] font-normal">
            campo · {campo} registros
          </Badge>
          <Badge variant="outline" className="text-[10px] font-normal">
            interno · {bairro.clientesIgreen} clientes
          </Badge>
          <Badge variant="outline" className="text-[10px] font-normal">
            ANEEL · contexto da distribuidora
          </Badge>
        </div>

        {/* Ações */}
        <div className="grid grid-cols-3 gap-1.5">
          <Button
            variant={filtros.bairros.includes(bairro.nome) ? "default" : "outline"}
            size="sm"
            className="h-8 text-[11px]"
            onClick={() =>
              setFiltros({
                bairros: filtros.bairros.includes(bairro.nome)
                  ? filtros.bairros.filter((b) => b !== bairro.nome)
                  : [...filtros.bairros, bairro.nome],
              })
            }
          >
            <SlidersHorizontal className="size-3" /> Filtrar bairro
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-[11px]" asChild>
            <a href={urlRota(bairro.centro[0], bairro.centro[1])} target="_blank" rel="noreferrer">
              <Route className="size-3" /> Traçar rota
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-[11px]"
            onClick={() => abrirRegistroRapido(undefined, bairro.nome)}
          >
            <Mic className="size-3" /> Registrar aqui
          </Button>
        </div>

        <p className="text-[10px] leading-snug text-muted-foreground">
          Concorrência inferida de registros de campo agregados. Nunca identifica clientes.
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Leads no recorte — sincronizada com filtros + viewport; hover acende o pin
// ---------------------------------------------------------------------------
function ListaRecorte({ leads }: { leads: Lead[] }) {
  const { setHoverLead, hoverLeadId, modo } = useTerritorio()
  const abrirDetalhe = useRadar((s) => s.abrirDetalhe)

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-lg border bg-background">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <p className="text-sm font-medium">Leads no recorte</p>
        <span className="text-[11px] text-muted-foreground">
          {leads.length} · {modo === "real" ? "filtros + área visível" : "filtros"}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {leads.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-muted-foreground">
            Nenhum lead no recorte — ajuste filtros ou navegue o mapa.
          </p>
        )}
        {leads.map((l) => (
          <button
            key={l.id}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-secondary/60",
              hoverLeadId === l.id && "bg-secondary/60",
            )}
            onMouseEnter={() => setHoverLead(l.id)}
            onMouseLeave={() => setHoverLead(null)}
            onClick={() => abrirDetalhe(l.id)}
          >
            <span className="size-2.5 shrink-0 rounded-full border border-white shadow" style={{ background: STATUS_PIN[l.status] }} />
            <span className="min-w-0 flex-1 truncate text-xs font-medium">{l.nome}</span>
            <span className="shrink-0 text-[10px] text-muted-foreground">{l.bairro}</span>
            <ProximaAcaoChip lead={l} className="shrink-0 scale-90" />
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Painel lateral completo
// ---------------------------------------------------------------------------
export function PainelTerritorio({ leadsRecorte, leadsVisiveisNoMapa }: { leadsRecorte: Lead[]; leadsVisiveisNoMapa: Lead[] }) {
  const { selecionarBairro, voarParaBairro, bairroSelecionadoId } = useTerritorio()
  const [busca, setBusca] = useState("")

  const sugestoes = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return []
    return BAIRROS_GEO.filter((b) => b.nome.toLowerCase().includes(q)).slice(0, 4)
  }, [busca])

  return (
    <div className="flex h-full w-full flex-col gap-2">
      {/* Busca de bairro/endereço */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar bairro ou endereço…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="h-9 bg-background/95 pl-8 text-sm shadow-sm backdrop-blur"
        />
        {sugestoes.length > 0 && (
          <div className="absolute inset-x-0 top-10 z-10 overflow-hidden rounded-md border bg-background shadow-md">
            {sugestoes.map((b) => (
              <button
                key={b.id}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/60"
                onClick={() => {
                  selecionarBairro(b.id)
                  voarParaBairro(b.nome)
                  setBusca("")
                }}
              >
                <MapPin className="size-3.5 text-muted-foreground" /> {b.nome}
              </button>
            ))}
          </div>
        )}
      </div>

      <Filtros nRecorte={leadsRecorte.length} />

      {bairroSelecionadoId && <PainelBairro leadsRecorte={leadsRecorte} />}

      <ListaRecorte leads={leadsVisiveisNoMapa} />

      <div className="flex items-center gap-1.5 rounded-lg border bg-background/95 px-3 py-1.5 text-[10px] text-muted-foreground shadow-sm backdrop-blur">
        <Zap className="size-3" /> Clique num bairro para leitura e ações · hover na lista acende o pin
      </div>
    </div>
  )
}
