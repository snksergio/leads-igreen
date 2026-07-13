import { format, isToday, isTomorrow, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarClock, Flame, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { Lead, StatusLead } from "@/data/types"
import { STATUS_LABEL, TIPO_ACAO_LABEL } from "@/data/types"
import {
  iniciais,
  isEsfriando,
  STATUS_BADGE,
  URGENCIA_CHIP,
  URGENCIA_DOT,
  urgenciaDoLead,
} from "@/lib/leads"

export function StatusBadge({ status }: { status: StatusLead }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_BADGE[status])}>
      {STATUS_LABEL[status]}
    </Badge>
  )
}

export function AvatarIniciais({ nome, className }: { nome: string; className?: string }) {
  return (
    <Avatar className={cn("size-7", className)}>
      <AvatarFallback className="text-[11px] font-semibold bg-neutral-100 text-neutral-600">
        {iniciais(nome)}
      </AvatarFallback>
    </Avatar>
  )
}

export function dataAcaoCurta(iso: string): string {
  const d = parseISO(iso)
  if (isToday(d)) return "hoje"
  if (isTomorrow(d)) return "amanhã"
  return format(d, "dd MMM", { locale: ptBR })
}

export function ProximaAcaoChip({ lead, className }: { lead: Lead; className?: string }) {
  const urg = urgenciaDoLead(lead)
  if (!lead.proximaAcao) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs",
          URGENCIA_CHIP.sem,
          className,
        )}
      >
        <span className={cn("size-1.5 rounded-full", URGENCIA_DOT.sem)} />
        Sem ação
      </span>
    )
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs whitespace-nowrap",
        URGENCIA_CHIP[urg],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", URGENCIA_DOT[urg])} />
      {TIPO_ACAO_LABEL[lead.proximaAcao.tipo]} · {dataAcaoCurta(lead.proximaAcao.data)}
    </span>
  )
}

export function WinBackBadge() {
  return (
    <Badge variant="outline" className="gap-1 bg-violet-50 text-violet-700 border-violet-200">
      <RotateCcw className="size-3" /> Win-back
    </Badge>
  )
}

export function EsfriandoBadge() {
  return (
    <Badge variant="outline" className="gap-1 bg-orange-50 text-orange-700 border-orange-200">
      <Flame className="size-3" /> Esfriando
    </Badge>
  )
}

export function LeadBadges({ lead }: { lead: Lead }) {
  return (
    <>
      {lead.winBack && <WinBackBadge />}
      {isEsfriando(lead) && <EsfriandoBadge />}
    </>
  )
}

export function ScoreIndicator({ score }: { score: number }) {
  const cor = score >= 70 ? "bg-neutral-900" : score >= 40 ? "bg-neutral-500" : "bg-neutral-300"
  return (
    <div className="flex items-center gap-2" title={`Score de prioridade: ${score}`}>
      <div className="h-1.5 w-10 rounded-full bg-neutral-100 overflow-hidden">
        <div className={cn("h-full rounded-full", cor)} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground w-5 text-right">{score}</span>
    </div>
  )
}

export function SemAcaoAviso() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-orange-600">
      <CalendarClock className="size-3.5" /> sem próxima ação
    </span>
  )
}
