// Meu dia — a agenda de execução do licenciado (substitui a "Fila de retornos").
// Responde uma pergunta só: "o que eu faço agora?"
// Ordem de trabalho: sugestões do Radar → atrasados → compromissos de hoje
// (com rota) → encaixes (esfriando) → prévia da semana. Registrar alimenta a
// meta do dia — negativa também conta.

import { useMemo, useState } from "react"
import { addDays, differenceInCalendarDays, format, isToday, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  Footprints,
  MessageCircle,
  Phone,
  RotateCcw,
  Route,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { Lead, TipoAcao } from "@/data/types"
import { TIPO_ACAO_LABEL } from "@/data/types"
import { formatMesAno, isEsfriando, urgenciaDoLead, urlWhatsAppContextual } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais, dataAcaoCurta, LeadBadges, StatusBadge } from "@/components/lead-bits"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

const META_DIARIA = 10 // registros/dia — meta de atividade (activity-based selling)

const ICONE_ACAO: Record<TipoAcao, typeof Phone> = {
  visita: Footprints,
  ligacao: Phone,
  whatsapp: MessageCircle,
}

function ultimoRegistro(lead: Lead): string {
  const comDetalhe = [...lead.eventos].reverse().find((e) => e.detalhe)
  return comDetalhe?.detalhe ?? lead.proximaAcao?.nota ?? "Sem contexto registrado"
}

// anel de progresso da meta do dia
function AnelMeta({ feitos }: { feitos: number }) {
  const pct = Math.min(1, feitos / META_DIARIA)
  const C = 2 * Math.PI * 15
  return (
    <div className="relative size-10 shrink-0">
      <svg viewBox="0 0 36 36" className="size-full -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" stroke="#e5e5e5" strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          stroke={pct >= 1 ? "#059669" : "#171717"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(pct * C, 1)} ${C}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums">
        {feitos}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// card de compromisso — foco em executar: registrar, remarcar, chamar
// ---------------------------------------------------------------------------
function CardCompromisso({ lead, atrasado }: { lead: Lead; atrasado?: boolean }) {
  const { abrirRegistroRapido, agendarRetorno, abrirDetalhe } = useRadar()
  const [remarcarAberto, setRemarcarAberto] = useState(false)
  const acao = lead.proximaAcao!
  const Icone = ICONE_ACAO[acao.tipo]
  const dias = differenceInCalendarDays(new Date(), parseISO(acao.data))

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-background p-3",
        atrasado && "border-red-200 bg-red-50/40",
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          atrasado ? "bg-red-100 text-red-600" : "bg-secondary text-foreground",
        )}
        title={TIPO_ACAO_LABEL[acao.tipo]}
      >
        <Icone className="size-4.5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button className="text-sm font-semibold hover:underline" onClick={() => abrirDetalhe(lead.id)}>
            {lead.nome}
          </button>
          <span className="text-xs text-muted-foreground">{lead.bairro}</span>
          <StatusBadge status={lead.status} />
          <LeadBadges lead={lead} />
          {atrasado && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
              <AlertTriangle className="size-3" />
              {dias === 1 ? "combinado ontem" : `combinado há ${dias} dias`}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {TIPO_ACAO_LABEL[acao.tipo]} combinada{acao.nota ? ` — “${acao.nota}”` : ` · último registro: “${ultimoRegistro(lead)}”`}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" className="h-8" onClick={() => abrirRegistroRapido(lead.id)}>
          <Zap className="size-3.5" /> Registrar
        </Button>
        <Popover open={remarcarAberto} onOpenChange={setRemarcarAberto}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8" title="Remarcar">
              <CalendarClock className="size-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72" align="end">
            <AgendarRetornoForm
              compacto
              confirmarLabel="Remarcar"
              onConfirm={(a) => {
                agendarRetorno(lead.id, a)
                setRemarcarAberto(false)
                toast.success(`${lead.nome} remarcado para ${dataAcaoCurta(a.data)}`)
              }}
            />
          </PopoverContent>
        </Popover>
        <Button variant="outline" size="sm" className="h-8" title="WhatsApp com mensagem pronta" asChild>
          <a href={urlWhatsAppContextual(lead)} target="_blank" rel="noreferrer">
            <MessageCircle className="size-3.5" />
          </a>
        </Button>
      </div>
    </div>
  )
}

// encaixe: lead esfriando que cabe no dia — a ação é agendar ou já registrar
function CardEncaixe({ lead }: { lead: Lead }) {
  const { abrirRegistroRapido, agendarRetorno, abrirDetalhe } = useRadar()
  const [aberto, setAberto] = useState(false)
  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed bg-background p-3">
      <AvatarIniciais nome={lead.nome} className="size-9" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button className="text-sm font-medium hover:underline" onClick={() => abrirDetalhe(lead.id)}>
            {lead.nome}
          </button>
          <span className="text-xs text-muted-foreground">{lead.bairro}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
            <Flame className="size-3" /> esfriando
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">“{ultimoRegistro(lead)}”</p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <Popover open={aberto} onOpenChange={setAberto}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <CalendarClock className="size-3.5" /> Agendar
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72" align="end">
            <AgendarRetornoForm
              compacto
              onConfirm={(a) => {
                agendarRetorno(lead.id, a)
                setAberto(false)
                toast.success(`${lead.nome} entrou na agenda (${dataAcaoCurta(a.data)})`)
              }}
            />
          </PopoverContent>
        </Popover>
        <Button size="sm" variant="outline" className="h-8" onClick={() => abrirRegistroRapido(lead.id)}>
          <Zap className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

// "Comece por aqui" — próxima melhor ação em até 3 cards (padrão Pipedrive AI)
type AcaoAgora = { lead: Lead; tipo: "atrasado" | "winback" | "esfriando"; frase: string }

function CardAcaoAgora({ acao }: { acao: AcaoAgora }) {
  const { abrirRegistroRapido, agendarRetorno } = useRadar()
  const [aberto, setAberto] = useState(false)
  const cor =
    acao.tipo === "atrasado" ? "border-red-200 bg-red-50/60" : acao.tipo === "winback" ? "border-violet-200 bg-violet-50/60" : "border-orange-200 bg-orange-50/60"
  return (
    <div className={cn("flex flex-1 basis-52 flex-col justify-between gap-2 rounded-lg border p-3", cor)}>
      <div>
        <p className="text-sm font-semibold">{acao.lead.nome}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{acao.frase}</p>
      </div>
      {acao.tipo === "atrasado" && (
        <Button size="sm" className="h-7 w-fit" onClick={() => abrirRegistroRapido(acao.lead.id)}>
          <Zap className="size-3" /> Registrar agora
        </Button>
      )}
      {acao.tipo === "winback" && (
        <Button size="sm" variant="outline" className="h-7 w-fit bg-background" asChild>
          <a href={urlWhatsAppContextual(acao.lead)} target="_blank" rel="noreferrer">
            <MessageCircle className="size-3" /> Chamar no WhatsApp
          </a>
        </Button>
      )}
      {acao.tipo === "esfriando" && (
        <Popover open={aberto} onOpenChange={setAberto}>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 w-fit bg-background">
              <CalendarClock className="size-3" /> Agendar retorno
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72">
            <AgendarRetornoForm
              compacto
              onConfirm={(a) => {
                agendarRetorno(acao.lead.id, a)
                setAberto(false)
                toast.success(`${acao.lead.nome} entrou na agenda`)
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

export function MeuDiaView() {
  const { leads, firstUse, abrirRegistroRapido } = useRadar()
  const base = firstUse ? [] : leads

  const dia = useMemo(() => {
    const ativos = base.filter((l) => l.proximaAcao && ["novo", "em_conversa", "retorno"].includes(l.status))
    const ordenar = (a: Lead, b: Lead) => a.proximaAcao!.data.localeCompare(b.proximaAcao!.data) || b.score - a.score

    const atrasados = ativos.filter((l) => urgenciaDoLead(l) === "atrasada").sort(ordenar)
    const hoje = ativos.filter((l) => urgenciaDoLead(l) === "hoje").sort((a, b) => b.score - a.score)
    const amanha = ativos
      .filter((l) => differenceInCalendarDays(parseISO(l.proximaAcao!.data), new Date()) === 1)
      .sort(ordenar)
    const semana = ativos
      .filter((l) => {
        const d = differenceInCalendarDays(parseISO(l.proximaAcao!.data), new Date())
        return d >= 2 && d <= 7
      })
      .sort(ordenar)
    const maisAdiante = ativos.filter(
      (l) => differenceInCalendarDays(parseISO(l.proximaAcao!.data), new Date()) > 7,
    ).length

    const feitosHoje = base.reduce(
      (acc, l) => acc + l.eventos.filter((e) => isToday(parseISO(e.data))).length,
      0,
    )

    // sequência de dias ativos (streak) — hoje conta se já registrou
    const diasComEvento = new Set(base.flatMap((l) => l.eventos.map((e) => e.data)))
    let streak = 0
    let cursor = new Date()
    if (!diasComEvento.has(format(cursor, "yyyy-MM-dd"))) cursor = addDays(cursor, -1)
    while (diasComEvento.has(format(cursor, "yyyy-MM-dd"))) {
      streak++
      cursor = addDays(cursor, -1)
    }

    const encaixes = base
      .filter(isEsfriando)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)

    const visitasDoDia = [...atrasados, ...hoje].filter((l) => l.proximaAcao!.tipo === "visita")

    // próxima melhor ação: 1 atrasado + 1 win-back vencendo + 1 esfriando
    const acoesAgora: AcaoAgora[] = []
    if (atrasados[0]) {
      const d = differenceInCalendarDays(new Date(), parseISO(atrasados[0].proximaAcao!.data))
      acoesAgora.push({
        lead: atrasados[0],
        tipo: "atrasado",
        frase: `Combinado furado há ${d === 1 ? "1 dia" : `${d} dias`} — resolva antes que esfrie.`,
      })
    }
    const winback = base
      .filter((l) => l.winBack && l.vencimentoContrato && l.status === "retorno")
      .sort((a, b) => (a.vencimentoContrato ?? "").localeCompare(b.vencimentoContrato ?? ""))[0]
    if (winback) {
      acoesAgora.push({
        lead: winback,
        tipo: "winback",
        frase: `Contrato ${winback.concorrente ?? "do concorrente"} vence ${formatMesAno(winback.vencimentoContrato!)} — hora de reaquecer.`,
      })
    }
    if (encaixes[0]) {
      acoesAgora.push({
        lead: encaixes[0],
        tipo: "esfriando",
        frase: "Melhor lead parado da carteira — um retorno agendado tira do limbo.",
      })
    }

    return { atrasados, hoje, amanha, semana, maisAdiante, feitosHoje, streak, encaixes, visitasDoDia, acoesAgora }
  }, [base])

  const totalDia = dia.atrasados.length + dia.hoje.length
  const diaLimpo = totalDia === 0

  function urlRotaDoDia(): string {
    const paradas = dia.visitasDoDia
    const destino = paradas[paradas.length - 1]
    const way = paradas.slice(0, -1).map((l) => `${l.lat},${l.lng}`).join("|")
    return `https://www.google.com/maps/dir/?api=1&destination=${destino.lat},${destino.lng}${way ? `&waypoints=${encodeURIComponent(way)}` : ""}&travelmode=driving`
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* cabeçalho do dia */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h2 className="text-lg font-semibold">Meu dia</h2>
          <p className="text-sm capitalize text-muted-foreground">
            {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </p>
        </div>
        {dia.visitasDoDia.length > 0 && (
          <Button size="sm" className="ml-auto h-8" asChild>
            <a href={urlRotaDoDia()} target="_blank" rel="noreferrer">
              <Route className="size-3.5" /> Traçar rota do dia ({dia.visitasDoDia.length} visita
              {dia.visitasDoDia.length > 1 ? "s" : ""})
            </a>
          </Button>
        )}
      </div>

      {/* placar do dia — inclui meta e sequência (atividade é progresso) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="rounded-lg border bg-background px-3 py-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Para hoje</p>
          <p className="text-xl font-bold tabular-nums">{totalDia}</p>
        </div>
        <div className={cn("rounded-lg border bg-background px-3 py-2.5", dia.atrasados.length > 0 && "border-red-200 bg-red-50/50")}>
          <p className="text-[11px] font-medium text-muted-foreground">Atrasados</p>
          <p className={cn("text-xl font-bold tabular-nums", dia.atrasados.length > 0 && "text-red-600")}>
            {dia.atrasados.length}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2.5">
          <AnelMeta feitos={dia.feitosHoje} />
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">Meta do dia</p>
            <p className="text-xs font-bold tabular-nums">
              {dia.feitosHoje}/{META_DIARIA}
              {dia.feitosHoje >= META_DIARIA && " ✓"}
            </p>
          </div>
        </div>
        <div className="rounded-lg border bg-background px-3 py-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Sequência</p>
          <p className="flex items-center gap-1 text-xl font-bold tabular-nums text-orange-600">
            <Flame className="size-4" />
            {dia.streak}
            <span className="text-[10px] font-medium text-muted-foreground">dia{dia.streak !== 1 ? "s" : ""}</span>
          </p>
        </div>
        <div className="rounded-lg border bg-background px-3 py-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">Win-back na semana</p>
          <p className="flex items-center gap-1 text-xl font-bold tabular-nums text-violet-700">
            <RotateCcw className="size-4" />
            {[...dia.hoje, ...dia.atrasados, ...dia.amanha, ...dia.semana].filter((l) => l.winBack).length}
          </p>
        </div>
      </div>

      {/* comece por aqui — próxima melhor ação */}
      {dia.acoesAgora.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Sparkles className="size-4 text-violet-500" /> O Radar sugere começar por aqui
          </h3>
          <div className="flex flex-wrap gap-2">
            {dia.acoesAgora.map((a) => (
              <CardAcaoAgora key={a.lead.id + a.tipo} acao={a} />
            ))}
          </div>
        </section>
      )}

      {/* 1. atrasados — resolver primeiro */}
      {dia.atrasados.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <AlertTriangle className="size-4" /> Combinados furados — resolva primeiro ({dia.atrasados.length})
          </h3>
          <div className="space-y-2">
            {dia.atrasados.map((l) => (
              <CardCompromisso key={l.id} lead={l} atrasado />
            ))}
          </div>
        </section>
      )}

      {/* 2. hoje */}
      {dia.hoje.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold">Compromissos de hoje ({dia.hoje.length})</h3>
          <div className="space-y-2">
            {dia.hoje.map((l) => (
              <CardCompromisso key={l.id} lead={l} />
            ))}
          </div>
        </section>
      )}

      {/* dia limpo */}
      {diaLimpo && (
        <div className="flex flex-col items-center rounded-lg border border-green-200 bg-green-50 py-10 text-center">
          <Sun className="size-8 text-green-600" />
          <p className="mt-2 text-sm font-semibold text-green-800">Dia limpo — nenhum compromisso pendente</p>
          <p className="mt-1 max-w-sm text-xs text-green-700">
            Bom dia para abrir porta nova ou reaquecer os leads abaixo. Cada registro conta como progresso.
          </p>
          <Button size="sm" className="mt-3" onClick={() => abrirRegistroRapido()}>
            <Zap className="size-3.5" /> Registrar uma abordagem
          </Button>
        </div>
      )}

      {/* 3. encaixes — reaquecer quem está esfriando */}
      {dia.encaixes.length > 0 && (
        <section>
          <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Flame className="size-4 text-orange-500" /> Para encaixar no dia
          </h3>
          <p className="mb-2 text-xs text-muted-foreground">
            Leads esfriando (7+ dias parados) — um retorno agendado tira do limbo.
          </p>
          <div className="space-y-2">
            {dia.encaixes.map((l) => (
              <CardEncaixe key={l.id} lead={l} />
            ))}
          </div>
        </section>
      )}

      {/* 4. prévia: amanhã e a semana */}
      {(dia.amanha.length > 0 || dia.semana.length > 0 || dia.maisAdiante > 0) && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">A seguir</h3>
          <div className="divide-y rounded-lg border bg-background">
            {[...dia.amanha, ...dia.semana].map((l) => {
              const Icone = ICONE_ACAO[l.proximaAcao!.tipo]
              return <PreviaLinha key={l.id} lead={l} Icone={Icone} />
            })}
            {dia.maisAdiante > 0 && (
              <p className="px-3 py-2.5 text-xs text-muted-foreground">
                + {dia.maisAdiante} retorno(s) programado(s) mais adiante — incluindo win-backs esperando o vencimento
                do concorrente.
              </p>
            )}
          </div>
        </section>
      )}

      {/* rodapé pedagógico */}
      <p className="flex items-center gap-1.5 pb-4 text-xs text-muted-foreground">
        <CheckCircle2 className="size-3.5 text-emerald-600" />
        Cumpriu um compromisso? Use <strong>Registrar</strong> — o resultado (até a negativa) vira progresso e agenda o
        próximo passo.
      </p>
    </div>
  )
}

function PreviaLinha({ lead, Icone }: { lead: Lead; Icone: typeof Phone }) {
  const { abrirDetalhe } = useRadar()
  return (
    <button
      className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-secondary/40"
      onClick={() => abrirDetalhe(lead.id)}
    >
      <Icone className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-sm">
        <span className="font-medium">{lead.nome}</span>
        <span className="text-muted-foreground"> · {lead.bairro}</span>
      </span>
      <LeadBadges lead={lead} />
      <span className="shrink-0 text-xs font-medium text-muted-foreground">{dataAcaoCurta(lead.proximaAcao!.data)}</span>
    </button>
  )
}
