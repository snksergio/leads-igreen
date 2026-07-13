import { useMemo, useState } from "react"
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarPlus, Trash2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import type { Lead } from "@/data/types"
import { BAIRROS, ORIGEM_LABEL } from "@/data/types"
import { FEIROES } from "@/data/mercado.seed"
import { contextoDoLead, ultimaAtividadeRelativa } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import {
  AvatarIniciais,
  LeadBadges,
  ProximaAcaoChip,
  ScoreIndicator,
  StatusBadge,
} from "@/components/lead-bits"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

function CelulaBairro({ lead }: { lead: Lead }) {
  const atualizarLead = useRadar((s) => s.atualizarLead)
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Select value={lead.bairro} onValueChange={(b) => atualizarLead(lead.id, { bairro: b })}>
        <SelectTrigger
          size="sm"
          className="h-7 border-transparent bg-transparent px-1.5 text-sm shadow-none hover:border-input"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BAIRROS.map((b) => (
            <SelectItem key={b} value={b}>
              {b}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function CelulaProximaAcao({ lead }: { lead: Lead }) {
  const agendarRetorno = useRadar((s) => s.agendarRetorno)
  const [aberto, setAberto] = useState(false)
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button className="rounded hover:bg-secondary/60 -m-0.5 p-0.5" title="Editar próxima ação">
            <ProximaAcaoChip lead={lead} />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-72" align="start">
          <AgendarRetornoForm
            compacto
            onConfirm={(acao) => {
              agendarRetorno(lead.id, acao)
              setAberto(false)
              toast.success(`Próxima ação de ${lead.nome} atualizada`)
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export function TabelaLeads({ leads }: { leads: Lead[] }) {
  const { abrirDetalhe, agendarRetornoLote, marcarSemInteresseLote, excluirLote } = useRadar()
  const [sorting, setSorting] = useState<SortingState>([{ id: "score", desc: true }])
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})
  const [loteAberto, setLoteAberto] = useState(false)

  const columns = useMemo<ColumnDef<Lead>[]>(
    () => [
      {
        id: "select",
        enableSorting: false,
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected() || (table.getIsSomeRowsSelected() && "indeterminate")}
            onCheckedChange={(v) => table.toggleAllRowsSelected(Boolean(v))}
            aria-label="Selecionar todos"
          />
        ),
        cell: ({ row }) => (
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
              aria-label={`Selecionar ${row.original.nome}`}
            />
          </div>
        ),
      },
      {
        id: "nome",
        accessorKey: "nome",
        header: "Nome",
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <AvatarIniciais nome={row.original.nome} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium">{row.original.nome}</span>
                <LeadBadges lead={row.original} />
              </div>
              <p className="text-[11px] text-muted-foreground">{row.original.telefone ?? "sem telefone"}</p>
            </div>
          </div>
        ),
      },
      {
        id: "bairro",
        accessorKey: "bairro",
        header: "Região",
        cell: ({ row }) => (
          <div>
            <CelulaBairro lead={row.original} />
            <p className="pl-1.5 text-[11px] text-muted-foreground">
              {row.original.cidade} · {row.original.uf}
            </p>
          </div>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "origem",
        accessorKey: "origem",
        header: "Origem",
        cell: ({ row }) => {
          const l = row.original
          const feirao = l.feiraoId ? FEIROES.find((f) => f.id === l.feiraoId) : undefined
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap",
                l.origem === "feirao" ? "border-amber-200 bg-amber-50 text-amber-800" : "bg-neutral-50 text-neutral-600",
              )}
              title={feirao ? `${feirao.nome} · ${feirao.cadastros} cadastros no evento` : undefined}
            >
              {l.origem === "feirao" && "⛺"}
              {feirao ? feirao.nome.replace("Feirão ", "Feirão · ") : ORIGEM_LABEL[l.origem]}
            </span>
          )
        },
      },
      {
        id: "contexto",
        header: "Contexto",
        accessorFn: (l) => contextoDoLead(l),
        cell: ({ row }) => (
          <span className="block max-w-56 truncate text-sm text-muted-foreground">
            {contextoDoLead(row.original)}
          </span>
        ),
      },
      {
        id: "proximaAcao",
        header: "Próxima ação",
        accessorFn: (l) => l.proximaAcao?.data ?? "9999",
        cell: ({ row }) => <CelulaProximaAcao lead={row.original} />,
      },
      {
        id: "ultimaAtividade",
        header: "Última atividade",
        accessorFn: (l) => -Math.max(...l.eventos.map((e) => new Date(e.data).getTime()), new Date(l.criadoEm).getTime()),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {ultimaAtividadeRelativa(row.original)}
          </span>
        ),
      },
      {
        id: "score",
        accessorKey: "score",
        header: "Score",
        cell: ({ row }) => <ScoreIndicator score={row.original.score} />,
      },
    ],
    [],
  )

  const table = useReactTable({
    data: leads,
    columns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getRowId: (l) => l.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const idsSelecionados = Object.keys(rowSelection).filter((id) => rowSelection[id])

  return (
    <div className="space-y-2">
      {idsSelecionados.length > 0 && (
        <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 shadow-sm">
          <span className="text-sm font-medium">{idsSelecionados.length} selecionado(s)</span>
          <div className="ml-auto flex items-center gap-1.5">
            <Popover open={loteAberto} onOpenChange={setLoteAberto}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <CalendarPlus className="size-3.5" /> Agendar retorno
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72" align="end">
                <AgendarRetornoForm
                  compacto
                  confirmarLabel={`Agendar para ${idsSelecionados.length} lead(s)`}
                  onConfirm={(acao) => {
                    agendarRetornoLote(idsSelecionados, acao)
                    setLoteAberto(false)
                    setRowSelection({})
                    toast.success(`Retorno agendado para ${idsSelecionados.length} lead(s)`)
                  }}
                />
              </PopoverContent>
            </Popover>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => {
                marcarSemInteresseLote(idsSelecionados)
                setRowSelection({})
                toast.success("Leads marcados como sem interesse", {
                  action: { label: "Desfazer", onClick: () => useRadar.getState().desfazerUltimo() },
                })
              }}
            >
              <XCircle className="size-3.5" /> Sem interesse
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-red-600 hover:text-red-700"
              onClick={() => {
                excluirLote(idsSelecionados)
                setRowSelection({})
                toast.success(`${idsSelecionados.length} lead(s) excluído(s)`, {
                  action: { label: "Desfazer", onClick: () => useRadar.getState().desfazerUltimo() },
                })
              }}
            >
              <Trash2 className="size-3.5" /> Excluir
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border bg-background">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((header) => {
                  const podeOrdenar = header.column.getCanSort()
                  const dir = header.column.getIsSorted()
                  return (
                    <TableHead key={header.id} className="h-9 text-xs">
                      {podeOrdenar ? (
                        <button
                          className="flex items-center gap-1 font-medium hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {dir === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : dir === "desc" ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className={cn("cursor-pointer", row.getIsSelected() && "bg-secondary/50")}
                onClick={() => abrirDetalhe(row.original.id)}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-1.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        {leads.length} lead(s) · clique na linha para abrir o detalhe · próxima ação e bairro editáveis na célula
      </p>
    </div>
  )
}
