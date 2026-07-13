import { useMemo, useState } from "react"
import { Download, Filter, Kanban as KanbanIcon, Search, Table2, Upload, X, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import type { Concorrente, Lead, MotivoNegativa, Origem, StatusLead } from "@/data/types"
import { BAIRROS, CONCORRENTES, MOTIVO_LABEL, MOTIVOS, ORIGEM_LABEL, STATUS_LABEL } from "@/data/types"
import { isEsfriando, URGENCIA_LABEL, urgenciaDoLead, type Urgencia } from "@/lib/leads"
import { useRadar, type ViewSalva } from "@/store/useRadar"
import { OnboardingChecklist } from "@/components/OnboardingChecklist"
import { ImportarDialog } from "@/components/ImportarDialog"
import { TabelaLeads } from "./TabelaLeads"
import { KanbanLeads } from "./KanbanLeads"

export interface FiltrosLeads {
  status: StatusLead[]
  ufs: string[]
  cidades: string[]
  bairros: string[]
  origens: Origem[]
  motivos: MotivoNegativa[]
  concorrentes: Concorrente[]
  urgencias: Urgencia[]
  esfriando: boolean
  busca: string
}

const FILTROS_VAZIOS: FiltrosLeads = {
  status: [],
  ufs: [],
  cidades: [],
  bairros: [],
  origens: [],
  motivos: [],
  concorrentes: [],
  urgencias: [],
  esfriando: false,
  busca: "",
}

const VIEWS: { id: ViewSalva; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "hoje", label: "Hoje" },
  { id: "winback", label: "Win-back" },
  { id: "esfriando", label: "Esfriando" },
  { id: "fechados", label: "Fechados" },
]

export function aplicarFiltros(leads: Lead[], view: ViewSalva, f: FiltrosLeads): Lead[] {
  let out = leads
  switch (view) {
    case "hoje":
      out = out.filter((l) => ["hoje", "atrasada"].includes(urgenciaDoLead(l)))
      break
    case "winback":
      out = out.filter((l) => l.winBack)
      break
    case "esfriando":
      out = out.filter(isEsfriando)
      break
    case "fechados":
      out = out.filter((l) => l.status === "fechado")
      break
  }
  if (f.status.length) out = out.filter((l) => f.status.includes(l.status))
  if (f.ufs.length) out = out.filter((l) => f.ufs.includes(l.uf))
  if (f.cidades.length) out = out.filter((l) => f.cidades.includes(l.cidade))
  if (f.bairros.length) out = out.filter((l) => f.bairros.includes(l.bairro))
  if (f.origens.length) out = out.filter((l) => f.origens.includes(l.origem))
  if (f.motivos.length) out = out.filter((l) => l.motivoNegativa && f.motivos.includes(l.motivoNegativa))
  if (f.concorrentes.length) out = out.filter((l) => l.concorrente && f.concorrentes.includes(l.concorrente))
  if (f.urgencias.length) out = out.filter((l) => f.urgencias.includes(urgenciaDoLead(l)))
  if (f.esfriando) out = out.filter(isEsfriando)
  if (f.busca.trim()) {
    const q = f.busca.trim().toLowerCase()
    out = out.filter(
      (l) =>
        l.nome.toLowerCase().includes(q) ||
        l.bairro.toLowerCase().includes(q) ||
        l.cidade.toLowerCase().includes(q) ||
        (l.concorrente ?? "").toLowerCase().includes(q) ||
        (l.telefone ?? "").toLowerCase().includes(q) ||
        (l.endereco ?? "").toLowerCase().includes(q),
    )
  }
  return out
}

function contarFiltrosAtivos(f: FiltrosLeads): number {
  return (
    f.status.length +
    f.ufs.length +
    f.cidades.length +
    f.bairros.length +
    f.origens.length +
    f.motivos.length +
    f.concorrentes.length +
    f.urgencias.length +
    (f.esfriando ? 1 : 0)
  )
}

function ChipFiltro({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        ativo ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-secondary/60",
      )}
    >
      {children}
    </button>
  )
}

function SecaoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{titulo}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function baixarArquivo(nome: string, conteudo: string) {
  const blob = new Blob(["﻿" + conteudo], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

const TEMPLATE_CSV = [
  "nome;telefone;bairro;endereco;cidade;uf;origem",
  "Dona Maria;34 99999-0000;Santa Mônica;Rua das Acácias 120;Uberlândia;MG;porta",
  "Carlos da Padaria;34 98888-1111;Tibery;;Uberlândia;MG;feirao",
].join("\n")

export function LeadsView({ carregando }: { carregando: boolean }) {
  const { leads, firstUse, modoLeads, setModoLeads, viewSalva, setViewSalva, abrirRegistroRapido, setNovoLeadAberto } =
    useRadar()
  const [filtros, setFiltros] = useState<FiltrosLeads>(FILTROS_VAZIOS)
  const [drawerAberto, setDrawerAberto] = useState(false)
  const [importarAberto, setImportarAberto] = useState(false)

  const visiveis = firstUse ? [] : leads
  const filtrados = useMemo(() => aplicarFiltros(visiveis, viewSalva, filtros), [visiveis, viewSalva, filtros])
  const nFiltros = contarFiltrosAtivos(filtros)

  // opções de região derivadas dos dados (estado > cidade > bairro)
  const ufs = useMemo(() => [...new Set(visiveis.map((l) => l.uf))].sort(), [visiveis])
  const cidades = useMemo(() => [...new Set(visiveis.map((l) => l.cidade))].sort(), [visiveis])

  function toggle<T>(lista: T[], item: T): T[] {
    return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]
  }

  function exportarCsv() {
    const esc = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`
    const cab = "nome;telefone;bairro;cidade;uf;endereco;status;origem;motivo_negativa;concorrente;vencimento;proxima_acao;data_proxima_acao;score;criado_em"
    const linhas = filtrados.map((l) =>
      [
        l.nome, l.telefone, l.bairro, l.cidade, l.uf, l.endereco, STATUS_LABEL[l.status], ORIGEM_LABEL[l.origem],
        l.motivoNegativa ? MOTIVO_LABEL[l.motivoNegativa] : "", l.concorrente, l.vencimentoContrato,
        l.proximaAcao?.tipo, l.proximaAcao?.data, l.score, l.criadoEm,
      ].map(esc).join(";"),
    )
    baixarArquivo(`radar-leads-${new Date().toISOString().slice(0, 10)}.csv`, [cab, ...linhas].join("\n"))
    toast.success(`${filtrados.length} lead(s) exportado(s) para CSV`)
  }

  if (carregando) {
    return (
      <div className="space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-8 w-40 ml-auto" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
    )
  }

  if (firstUse) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-background py-24 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-secondary mb-4">
          <Zap className="size-6 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold">Sua carteira começa aqui</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Você ainda não tem leads próprios — mas o Radar já chega cheio: abra o{" "}
          <strong>Mapa da região</strong> para ver a leitura de concorrência e as áreas já trabalhadas pela rede.
        </p>
        <div className="mt-5 flex gap-2">
          <Button onClick={() => abrirRegistroRapido()}>
            <Zap className="size-4" /> Fazer o primeiro registro
          </Button>
          <Button variant="outline" onClick={() => setNovoLeadAberto(true)}>
            Cadastrar um lead
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <OnboardingChecklist />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Views salvas">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={viewSalva === v.id}
              onClick={() => setViewSalva(v.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                viewSalva === v.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="relative ml-auto">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar nome, telefone, bairro…"
            value={filtros.busca}
            onChange={(e) => setFiltros({ ...filtros, busca: e.target.value })}
            className="h-8 w-60 pl-8 text-sm"
          />
        </div>

        <Button variant="outline" size="sm" className="h-8" onClick={() => setDrawerAberto(true)}>
          <Filter className="size-3.5" />
          Filtros
          {nFiltros > 0 && (
            <Badge className="ml-1 size-4 justify-center rounded-full p-0 text-[10px]">{nFiltros}</Badge>
          )}
        </Button>

        {nFiltros > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-muted-foreground"
            onClick={() => setFiltros({ ...FILTROS_VAZIOS, busca: filtros.busca })}
          >
            <X className="size-3.5" /> Limpar
          </Button>
        )}

        <Separator orientation="vertical" className="!h-6" />

        {/* Import/Export */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <Upload className="size-3.5" /> Importar
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Planilha de leads</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setImportarAberto(true)}>Importar arquivo (.csv)</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => baixarArquivo("radar-template-leads.csv", TEMPLATE_CSV)}>
              Baixar template (.csv)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" size="sm" className="h-8" onClick={exportarCsv}>
          <Download className="size-3.5" /> Exportar
        </Button>

        <div className="flex rounded-md border bg-background p-0.5" role="group" aria-label="Modo de visão">
          <button
            onClick={() => setModoLeads("tabela")}
            aria-pressed={modoLeads === "tabela"}
            className={cn(
              "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium",
              modoLeads === "tabela" ? "bg-secondary text-foreground" : "text-muted-foreground",
            )}
          >
            <Table2 className="size-3.5" /> Tabela
          </button>
          <button
            onClick={() => setModoLeads("kanban")}
            aria-pressed={modoLeads === "kanban"}
            className={cn(
              "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium",
              modoLeads === "kanban" ? "bg-secondary text-foreground" : "text-muted-foreground",
            )}
          >
            <KanbanIcon className="size-3.5" /> Kanban
          </button>
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-background py-16 text-center">
          <p className="text-sm font-medium">Nenhum lead com esses filtros</p>
          <p className="mt-1 text-xs text-muted-foreground">Ajuste os filtros ou limpe a busca para ver a carteira.</p>
        </div>
      ) : modoLeads === "tabela" ? (
        <TabelaLeads leads={filtrados} />
      ) : (
        <KanbanLeads leads={filtrados} />
      )}

      <ImportarDialog open={importarAberto} onOpenChange={setImportarAberto} />

      {/* Drawer de filtros — filtra por qualquer coluna da tabela */}
      <Sheet open={drawerAberto} onOpenChange={setDrawerAberto}>
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          <SheetHeader className="pb-2">
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription>
              {filtrados.length} lead(s) no resultado · os filtros aplicam na hora
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
            <SecaoFiltro titulo="Região · Estado">
              {ufs.map((uf) => (
                <ChipFiltro key={uf} ativo={filtros.ufs.includes(uf)} onClick={() => setFiltros({ ...filtros, ufs: toggle(filtros.ufs, uf) })}>
                  {uf}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Região · Cidade">
              {cidades.map((c) => (
                <ChipFiltro key={c} ativo={filtros.cidades.includes(c)} onClick={() => setFiltros({ ...filtros, cidades: toggle(filtros.cidades, c) })}>
                  {c}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Região · Bairro">
              {BAIRROS.map((b) => (
                <ChipFiltro key={b} ativo={filtros.bairros.includes(b)} onClick={() => setFiltros({ ...filtros, bairros: toggle(filtros.bairros, b) })}>
                  {b}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Status">
              {(Object.keys(STATUS_LABEL) as StatusLead[]).map((s) => (
                <ChipFiltro key={s} ativo={filtros.status.includes(s)} onClick={() => setFiltros({ ...filtros, status: toggle(filtros.status, s) })}>
                  {STATUS_LABEL[s]}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Origem">
              {(Object.keys(ORIGEM_LABEL) as Origem[]).map((o) => (
                <ChipFiltro key={o} ativo={filtros.origens.includes(o)} onClick={() => setFiltros({ ...filtros, origens: toggle(filtros.origens, o) })}>
                  {o === "feirao" ? "⛺ " : ""}
                  {ORIGEM_LABEL[o]}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Urgência da próxima ação">
              {(Object.keys(URGENCIA_LABEL) as Urgencia[]).map((u) => (
                <ChipFiltro key={u} ativo={filtros.urgencias.includes(u)} onClick={() => setFiltros({ ...filtros, urgencias: toggle(filtros.urgencias, u) })}>
                  {URGENCIA_LABEL[u]}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Motivo da negativa">
              {MOTIVOS.map((m) => (
                <ChipFiltro key={m} ativo={filtros.motivos.includes(m)} onClick={() => setFiltros({ ...filtros, motivos: toggle(filtros.motivos, m) })}>
                  {MOTIVO_LABEL[m]}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <SecaoFiltro titulo="Concorrente">
              {CONCORRENTES.map((c) => (
                <ChipFiltro key={c} ativo={filtros.concorrentes.includes(c)} onClick={() => setFiltros({ ...filtros, concorrentes: toggle(filtros.concorrentes, c) })}>
                  {c}
                </ChipFiltro>
              ))}
            </SecaoFiltro>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="filtro-esfriando" className="text-sm">Só leads esfriando</Label>
                <p className="text-xs text-muted-foreground">7+ dias sem evento e sem próxima ação</p>
              </div>
              <Switch id="filtro-esfriando" checked={filtros.esfriando} onCheckedChange={(v) => setFiltros({ ...filtros, esfriando: v })} />
            </div>
          </div>

          <div className="flex gap-2 border-t px-4 py-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={nFiltros === 0}
              onClick={() => setFiltros({ ...FILTROS_VAZIOS, busca: filtros.busca })}
            >
              <X className="size-4" /> Limpar tudo
            </Button>
            <Button className="flex-1" onClick={() => setDrawerAberto(false)}>
              Ver {filtrados.length} lead(s)
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
