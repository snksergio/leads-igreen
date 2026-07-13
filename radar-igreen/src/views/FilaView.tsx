import { useMemo, useState } from "react"
import { differenceInCalendarDays, parseISO } from "date-fns"
import { CalendarClock, CheckCircle2, MessageCircle, Sun, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Lead } from "@/data/types"
import { telefoneParaWhatsApp, urgenciaDoLead } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais, LeadBadges, ProximaAcaoChip } from "@/components/lead-bits"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

function ultimoRegistro(lead: Lead): string {
  const comDetalhe = [...lead.eventos].reverse().find((e) => e.detalhe)
  return comDetalhe?.detalhe ?? lead.proximaAcao?.nota ?? "Sem contexto registrado"
}

function CardFila({ lead }: { lead: Lead }) {
  const { abrirRegistroRapido, agendarRetorno, abrirDetalhe } = useRadar()
  const [remarcarAberto, setRemarcarAberto] = useState(false)

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-background p-3">
      <AvatarIniciais nome={lead.nome} className="size-9" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button className="text-sm font-medium hover:underline" onClick={() => abrirDetalhe(lead.id)}>
            {lead.nome}
          </button>
          <span className="text-xs text-muted-foreground">{lead.bairro}</span>
          <ProximaAcaoChip lead={lead} />
          <LeadBadges lead={lead} />
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">“{ultimoRegistro(lead)}”</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" className="h-8" onClick={() => abrirRegistroRapido(lead.id)}>
          <Zap className="size-3.5" /> Registrar
        </Button>
        <Popover open={remarcarAberto} onOpenChange={setRemarcarAberto}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <CalendarClock className="size-3.5" /> Remarcar
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72" align="end">
            <AgendarRetornoForm
              compacto
              confirmarLabel="Remarcar"
              onConfirm={(acao) => {
                agendarRetorno(lead.id, acao)
                setRemarcarAberto(false)
                toast.success(`Retorno de ${lead.nome} remarcado`)
              }}
            />
          </PopoverContent>
        </Popover>
        <Button variant="outline" size="sm" className="h-8" asChild>
          <a href={telefoneParaWhatsApp(lead.telefone)} target="_blank" rel="noreferrer">
            <MessageCircle className="size-3.5" /> WhatsApp
          </a>
        </Button>
      </div>
    </div>
  )
}

function Grupo({ titulo, leads, destaque }: { titulo: string; leads: Lead[]; destaque?: boolean }) {
  if (leads.length === 0) return null
  return (
    <section>
      <h3 className={destaque ? "mb-2 text-sm font-semibold" : "mb-2 text-sm font-semibold text-muted-foreground"}>
        {titulo} <span className="font-normal text-muted-foreground">({leads.length})</span>
      </h3>
      <div className="space-y-2">
        {leads.map((l) => (
          <CardFila key={l.id} lead={l} />
        ))}
      </div>
    </section>
  )
}

export function FilaView() {
  const { leads, firstUse } = useRadar()

  const grupos = useMemo(() => {
    const comAcao = (firstUse ? [] : leads).filter(
      (l) => l.proximaAcao && ["novo", "em_conversa", "retorno"].includes(l.status),
    )
    const orden = (a: Lead, b: Lead) => a.proximaAcao!.data.localeCompare(b.proximaAcao!.data)
    const hoje: Lead[] = []
    const semana: Lead[] = []
    const proximos: Lead[] = []
    for (const l of comAcao) {
      const urg = urgenciaDoLead(l)
      const dias = differenceInCalendarDays(parseISO(l.proximaAcao!.data), new Date())
      if (urg === "atrasada" || urg === "hoje") hoje.push(l)
      else if (dias <= 7) semana.push(l)
      else proximos.push(l)
    }
    // atrasados primeiro no grupo de hoje
    hoje.sort((a, b) => {
      const ua = urgenciaDoLead(a) === "atrasada" ? 0 : 1
      const ub = urgenciaDoLead(b) === "atrasada" ? 0 : 1
      return ua - ub || orden(a, b)
    })
    semana.sort(orden)
    proximos.sort(orden)
    return { hoje, semana, proximos }
  }, [leads, firstUse])

  const vazioTotal = grupos.hoje.length + grupos.semana.length + grupos.proximos.length === 0

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Fila de retornos</h2>
        <p className="text-sm text-muted-foreground">Todo retorno combinado, no dia certo — nada se perde no caderno.</p>
      </div>

      {grupos.hoje.length === 0 && !vazioTotal && (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <Sun className="size-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-800">Dia limpo!</p>
            <p className="text-xs text-green-700">
              Nenhum retorno pendente hoje — bom dia para abrir porta nova ou adiantar os da semana.
            </p>
          </div>
        </div>
      )}

      {vazioTotal && (
        <div className="flex flex-col items-center rounded-lg border border-dashed bg-background py-16 text-center">
          <CheckCircle2 className="size-8 text-green-500" />
          <p className="mt-3 text-sm font-medium">Nenhum retorno agendado</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Quando você combinar um retorno no Registro rápido, ele aparece aqui no dia certo.
          </p>
        </div>
      )}

      <Grupo titulo="Hoje" leads={grupos.hoje} destaque />
      <Grupo titulo="Esta semana" leads={grupos.semana} />
      <Grupo titulo="Próximos" leads={grupos.proximos} />
    </div>
  )
}
