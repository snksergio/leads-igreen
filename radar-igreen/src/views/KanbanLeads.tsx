import { useMemo, useState } from "react"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Lead, StatusLead } from "@/data/types"
import { STATUS_LABEL } from "@/data/types"
import { contextoDoLead } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais, LeadBadges, ProximaAcaoChip } from "@/components/lead-bits"
import { NegativaForm } from "@/components/NegativaForm"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

const COLUNAS: StatusLead[] = ["novo", "em_conversa", "retorno", "fechado", "negativa"]

function CardLead({ lead, overlay = false }: { lead: Lead; overlay?: boolean }) {
  const abrirDetalhe = useRadar((s) => s.abrirDetalhe)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id })

  return (
    <div
      ref={overlay ? undefined : setNodeRef}
      {...(overlay ? {} : { ...attributes, ...listeners })}
      onClick={() => !isDragging && abrirDetalhe(lead.id)}
      className={cn(
        "cursor-grab rounded-md border bg-background p-2.5 shadow-xs transition-shadow hover:shadow-sm",
        isDragging && "opacity-40",
        overlay && "rotate-2 shadow-lg cursor-grabbing",
      )}
    >
      <div className="flex items-center gap-2">
        <AvatarIniciais nome={lead.nome} className="size-6" />
        <span className="truncate text-sm font-medium">{lead.nome}</span>
      </div>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {lead.bairro}
        {contextoDoLead(lead) !== "—" && <> · {contextoDoLead(lead)}</>}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <ProximaAcaoChip lead={lead} />
        <LeadBadges lead={lead} />
      </div>
    </div>
  )
}

function Coluna({ status, leads }: { status: StatusLead; leads: Lead[] }) {
  const { isOver, setNodeRef } = useDroppable({ id: status })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-64 shrink-0 flex-col rounded-lg border bg-neutral-100/60 transition-colors",
        isOver && "border-primary/50 bg-secondary",
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="text-sm font-semibold">{STATUS_LABEL[status]}</span>
        <span className="rounded-full bg-background px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground border">
          {leads.length}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {leads.map((l) => (
          <CardLead key={l.id} lead={l} />
        ))}
        {leads.length === 0 && (
          <div className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
            Solte um card aqui
          </div>
        )}
      </div>
    </div>
  )
}

type FormFase =
  | { tipo: "negativa"; lead: Lead }
  | { tipo: "retorno"; lead: Lead }
  | { tipo: "fechado"; lead: Lead }
  | null

export function KanbanLeads({ leads }: { leads: Lead[] }) {
  const { moverStatus, agendarRetorno } = useRadar()
  const [arrastando, setArrastando] = useState<Lead | null>(null)
  const [formFase, setFormFase] = useState<FormFase>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const porStatus = useMemo(() => {
    const m = new Map<StatusLead, Lead[]>(COLUNAS.map((s) => [s, []]))
    for (const l of leads) m.get(l.status)?.push(l)
    for (const lista of m.values()) lista.sort((a, b) => b.score - a.score)
    return m
  }, [leads])

  function onDragStart(e: DragStartEvent) {
    setArrastando(leads.find((l) => l.id === e.active.id) ?? null)
  }

  function onDragEnd(e: DragEndEvent) {
    setArrastando(null)
    const lead = leads.find((l) => l.id === e.active.id)
    const destino = e.over?.id as StatusLead | undefined
    if (!lead || !destino || destino === lead.status) return

    // Formulário de fase (padrão Pipefy): colunas que exigem dados abrem mini-form
    if (destino === "negativa") setFormFase({ tipo: "negativa", lead })
    else if (destino === "retorno") setFormFase({ tipo: "retorno", lead })
    else if (destino === "fechado") setFormFase({ tipo: "fechado", lead })
    else moverStatus(lead.id, destino)
  }

  return (
    <>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-2" style={{ minHeight: "calc(100vh - 220px)" }}>
          {COLUNAS.map((s) => (
            <Coluna key={s} status={s} leads={porStatus.get(s) ?? []} />
          ))}
        </div>
        <DragOverlay>{arrastando && <CardLead lead={arrastando} overlay />}</DragOverlay>
      </DndContext>

      {/* Mini-form contextual — cancelar devolve o card (nada é aplicado) */}
      <Dialog open={formFase !== null} onOpenChange={(aberto) => !aberto && setFormFase(null)}>
        <DialogContent className="sm:max-w-md">
          {formFase?.tipo === "negativa" && (
            <>
              <DialogHeader>
                <DialogTitle>Negativa — {formFase.lead.nome}</DialogTitle>
                <DialogDescription>
                  Registrar o “não” conta como atividade. Com o motivo, ele vira dado útil.
                </DialogDescription>
              </DialogHeader>
              <NegativaForm
                onConfirm={(d) => {
                  moverStatus(formFase.lead.id, "negativa", {
                    motivoNegativa: d.motivo,
                    concorrente: d.concorrente,
                    vencimentoContrato: d.vencimentoContrato,
                  })
                  setFormFase(null)
                  if (d.vencimentoContrato) {
                    toast.success("Vencimento anotado — retorno win-back agendado automaticamente", {
                      description: `${formFase.lead.nome} entrou na fila com badge win-back.`,
                    })
                  } else {
                    toast.success("Negativa registrada — atividade contou ✓")
                  }
                }}
              />
            </>
          )}

          {formFase?.tipo === "retorno" && (
            <>
              <DialogHeader>
                <DialogTitle>Retorno — {formFase.lead.nome}</DialogTitle>
                <DialogDescription>Todo retorno precisa de uma data combinada.</DialogDescription>
              </DialogHeader>
              <AgendarRetornoForm
                onConfirm={(acao) => {
                  moverStatus(formFase.lead.id, "retorno")
                  agendarRetorno(formFase.lead.id, acao)
                  setFormFase(null)
                  toast.success(`Retorno de ${formFase.lead.nome} agendado`)
                }}
              />
            </>
          )}

          {formFase?.tipo === "fechado" && (
            <>
              <DialogHeader>
                <DialogTitle>Fechou com {formFase.lead.nome}?</DialogTitle>
                <DialogDescription>O lead vai para a coluna Fechado.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setFormFase(null)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    moverStatus(formFase.lead.id, "fechado", { proximaAcao: undefined })
                    setFormFase(null)
                    toast.success("Fechado! 🎉", { description: "Bom momento para pedir indicações na vizinhança." })
                  }}
                >
                  Confirmar fechamento
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
