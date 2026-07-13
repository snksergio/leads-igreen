// Detalhe do lead como modal central de atendimento: dados editáveis,
// observações, anexos (mock), histórico com remoção de registros manuais
// e ações — o lead é também um atendimento em andamento.

import { useEffect, useState } from "react"
import { format, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  ArrowRightLeft,
  CalendarClock,
  Check,
  DoorOpen,
  MessageCircle,
  Mic,
  Paperclip,
  Save,
  Sparkles,
  StickyNote,
  Trash2,
  Undo2,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { Evento, Origem } from "@/data/types"
import { BAIRROS, ORIGEM_LABEL } from "@/data/types"
import { FEIROES } from "@/data/mercado.seed"
import { resumirLead } from "@/ai"
import { urlWhatsAppContextual } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais, LeadBadges, ProximaAcaoChip, ScoreIndicator, StatusBadge } from "@/components/lead-bits"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

const ICONE_EVENTO: Record<Evento["tipo"], typeof DoorOpen> = {
  abordagem: DoorOpen,
  retorno_cumprido: Undo2,
  mudanca_status: ArrowRightLeft,
  nota: StickyNote,
  voz: Mic,
  anexo: Paperclip,
}

const ROTULO_EVENTO: Record<Evento["tipo"], string> = {
  abordagem: "Abordagem",
  retorno_cumprido: "Retorno cumprido",
  mudanca_status: "Mudança de status",
  nota: "Observação",
  voz: "Registro por voz",
  anexo: "Anexo",
}

// registros manuais podem ser removidos; o rastro do processo, não
const REMOVIVEIS: Evento["tipo"][] = ["nota", "anexo", "voz"]

const ANEXOS_EXEMPLO = ["conta-de-luz.pdf", "foto-fachada.jpg", "contrato-assinado.pdf", "documento-titular.pdf"]
let proximoAnexo = 0

export function LeadDetalhe() {
  const {
    leads,
    leadDetalheId,
    abrirDetalhe,
    abrirRegistroRapido,
    agendarRetorno,
    moverStatus,
    atualizarLead,
    adicionarObservacao,
    adicionarAnexo,
    removerEvento,
    reduceMotion,
  } = useRadar()
  const lead = leads.find((l) => l.id === leadDetalheId) ?? null

  const [resumo, setResumo] = useState<string | null>(null)
  const [remarcarAberto, setRemarcarAberto] = useState(false)
  const [observacao, setObservacao] = useState("")

  // dados editáveis (rascunho local até salvar)
  const [rascunho, setRascunho] = useState({ nome: "", telefone: "", endereco: "", bairro: "", cidade: "", uf: "", origem: "porta" as Origem })

  useEffect(() => {
    setResumo(null)
    setObservacao("")
    if (!lead) return
    setRascunho({
      nome: lead.nome,
      telefone: lead.telefone ?? "",
      endereco: lead.endereco ?? "",
      bairro: lead.bairro,
      cidade: lead.cidade,
      uf: lead.uf,
      origem: lead.origem,
    })
    let ativo = true
    resumirLead(lead, reduceMotion).then((r) => ativo && setResumo(r))
    return () => {
      ativo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadDetalheId])

  if (!lead) return null

  const sujo =
    rascunho.nome !== lead.nome ||
    rascunho.telefone !== (lead.telefone ?? "") ||
    rascunho.endereco !== (lead.endereco ?? "") ||
    rascunho.bairro !== lead.bairro ||
    rascunho.cidade !== lead.cidade ||
    rascunho.uf !== lead.uf ||
    rascunho.origem !== lead.origem

  const feirao = lead.feiraoId ? FEIROES.find((f) => f.id === lead.feiraoId) : undefined
  const eventosOrdenados = [...lead.eventos].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))

  function salvarDados() {
    atualizarLead(lead!.id, {
      nome: rascunho.nome.trim() || lead!.nome,
      telefone: rascunho.telefone.trim() || undefined,
      endereco: rascunho.endereco.trim() || undefined,
      bairro: rascunho.bairro,
      cidade: rascunho.cidade.trim() || lead!.cidade,
      uf: rascunho.uf.trim().toUpperCase() || lead!.uf,
      origem: rascunho.origem,
    })
    toast.success("Dados do lead atualizados")
  }

  function salvarObservacao() {
    const texto = observacao.trim()
    if (!texto) return
    adicionarObservacao(lead!.id, texto)
    setObservacao("")
    toast.success("Observação registrada no atendimento")
  }

  function anexarArquivo() {
    const nome = ANEXOS_EXEMPLO[proximoAnexo % ANEXOS_EXEMPLO.length]
    proximoAnexo++
    adicionarAnexo(lead!.id, nome)
    toast.success(`Anexo "${nome}" adicionado (simulado)`)
  }

  return (
    <Dialog open={leadDetalheId !== null} onOpenChange={(a) => !a && abrirDetalhe(null)}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        {/* cabeçalho do atendimento */}
        <div className="flex flex-wrap items-center gap-3 border-b px-5 py-4">
          <AvatarIniciais nome={lead.nome} className="size-11" />
          <div className="min-w-0">
            <DialogTitle className="text-base leading-tight">{lead.nome}</DialogTitle>
            <DialogDescription className="text-xs">
              {lead.bairro} · {lead.cidade}/{lead.uf}
              {lead.endereco ? ` · ${lead.endereco}` : ""}
            </DialogDescription>
          </div>
          <div className="flex items-center gap-1.5">
            <StatusBadge status={lead.status} />
            <LeadBadges lead={lead} />
          </div>
          <div className="ml-auto flex items-center gap-1.5 pr-6">
            <ScoreIndicator score={lead.score} />
            <Button
              size="sm"
              className="h-8"
              onClick={() => {
                abrirDetalhe(null)
                abrirRegistroRapido(lead.id)
              }}
            >
              <Zap className="size-3.5" /> Registrar
            </Button>
            {lead.status !== "fechado" && (
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                onClick={() => {
                  moverStatus(lead.id, "fechado", { proximaAcao: undefined })
                  toast.success("Fechado! 🎉")
                }}
              >
                <Check className="size-3.5" /> Fechar
              </Button>
            )}
            <Button variant="outline" size="sm" className="h-8" title="Abre com mensagem pronta pelo contexto" asChild>
              <a href={urlWhatsAppContextual(lead)} target="_blank" rel="noreferrer">
                <MessageCircle className="size-3.5" /> WhatsApp
              </a>
            </Button>
          </div>
        </div>

        {/* corpo em duas colunas */}
        <div className="grid min-h-0 flex-1 md:grid-cols-[320px_1fr]">
          {/* dados do lead (editável) */}
          <div className="min-h-0 space-y-4 overflow-y-auto border-b p-4 md:border-b-0 md:border-r">
            <p className="text-xs font-semibold text-muted-foreground">Dados do lead</p>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs">Nome</Label>
                <Input className="h-8 text-sm" value={rascunho.nome} onChange={(e) => setRascunho({ ...rascunho, nome: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Telefone</Label>
                <Input className="h-8 text-sm" placeholder="34 9…" value={rascunho.telefone} onChange={(e) => setRascunho({ ...rascunho, telefone: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Endereço</Label>
                <Input className="h-8 text-sm" placeholder="Rua e número" value={rascunho.endereco} onChange={(e) => setRascunho({ ...rascunho, endereco: e.target.value })} />
              </div>
              <div className="grid grid-cols-[1fr_1fr] gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Bairro</Label>
                  <Select value={rascunho.bairro} onValueChange={(b) => setRascunho({ ...rascunho, bairro: b })}>
                    <SelectTrigger size="sm" className="w-full">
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
                <div className="grid grid-cols-[1fr_52px] gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Cidade</Label>
                    <Input className="h-8 text-sm" value={rascunho.cidade} onChange={(e) => setRascunho({ ...rascunho, cidade: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">UF</Label>
                    <Input className="h-8 text-sm uppercase" maxLength={2} value={rascunho.uf} onChange={(e) => setRascunho({ ...rascunho, uf: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Origem</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(ORIGEM_LABEL) as Origem[]).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setRascunho({ ...rascunho, origem: o })}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium",
                        rascunho.origem === o ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                      )}
                    >
                      {o === "feirao" ? "⛺ " : ""}
                      {ORIGEM_LABEL[o]}
                    </button>
                  ))}
                </div>
              </div>
              {sujo && (
                <Button size="sm" className="w-full" onClick={salvarDados}>
                  <Save className="size-3.5" /> Salvar alterações
                </Button>
              )}
            </div>

            {feirao && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-800">⛺ Veio do {feirao.nome}</p>
                <p className="mt-0.5 text-[11px] text-amber-700">
                  {format(parseISO(feirao.data), "dd 'de' MMMM", { locale: ptBR })} · {feirao.cadastros} cadastros no evento
                </p>
              </div>
            )}

            <Separator />

            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Próxima ação</p>
                <div className="mt-1">
                  <ProximaAcaoChip lead={lead} />
                </div>
                {lead.proximaAcao?.nota && <p className="mt-1 text-xs text-muted-foreground">“{lead.proximaAcao.nota}”</p>}
              </div>
              <Popover open={remarcarAberto} onOpenChange={setRemarcarAberto}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 shrink-0">
                    <CalendarClock className="size-3.5" /> Editar
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72" align="end">
                  <AgendarRetornoForm
                    onConfirm={(acao) => {
                      agendarRetorno(lead.id, acao)
                      setRemarcarAberto(false)
                      toast.success("Próxima ação atualizada")
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="rounded-lg border bg-secondary/30 p-3">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-violet-600">
                <Sparkles className="size-3.5" /> Resumo do Radar
              </p>
              {resumo ? (
                <p className="text-sm leading-relaxed">{resumo}</p>
              ) : (
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-4/5" />
                </div>
              )}
            </div>
          </div>

          {/* atendimento: observações + anexos + histórico */}
          <div className="flex min-h-0 flex-col">
            <div className="border-b p-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Registrar no atendimento</p>
              <textarea
                className="min-h-16 w-full resize-none rounded-md border bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                placeholder="Observação do atendimento (ex.: prefere visita à tarde, conta em nome do filho…)"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) salvarObservacao()
                }}
              />
              <div className="mt-2 flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-8" onClick={anexarArquivo}>
                  <Paperclip className="size-3.5" /> Anexar arquivo
                </Button>
                <Button size="sm" className="ml-auto h-8" disabled={!observacao.trim()} onClick={salvarObservacao}>
                  <StickyNote className="size-3.5" /> Salvar observação
                </Button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <p className="mb-3 text-xs font-semibold text-muted-foreground">
                Histórico do atendimento <span className="font-normal">({eventosOrdenados.length})</span>
              </p>
              <div>
                {eventosOrdenados.map((e, i) => {
                  const Icone = ICONE_EVENTO[e.tipo]
                  return (
                    <div key={e.id} className="group relative flex gap-3 pb-4">
                      {i < eventosOrdenados.length - 1 && <span className="absolute left-[13px] top-7 h-full w-px bg-border" />}
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-full border bg-background",
                          e.tipo === "anexo" && "border-sky-200 bg-sky-50",
                        )}
                      >
                        <Icone className={cn("size-3.5 text-muted-foreground", e.tipo === "anexo" && "text-sky-600")} />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-sm font-medium">
                          {ROTULO_EVENTO[e.tipo]}
                          {e.resultado && (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                              · {e.resultado === "fechou" ? "fechou" : e.resultado === "pediu_retorno" ? "pediu retorno" : "negativa"}
                            </span>
                          )}
                        </p>
                        {e.detalhe &&
                          (e.tipo === "anexo" ? (
                            <button
                              className="text-xs text-sky-700 underline-offset-2 hover:underline"
                              onClick={() => toast.info(`Abrir "${e.detalhe}" — simulado no protótipo`)}
                            >
                              📎 {e.detalhe}
                            </button>
                          ) : (
                            <p className="text-xs text-muted-foreground">{e.detalhe}</p>
                          ))}
                        <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                          {format(parseISO(e.data), "dd 'de' MMMM", { locale: ptBR })}
                        </p>
                      </div>
                      {REMOVIVEIS.includes(e.tipo) && (
                        <button
                          className="mt-1 text-muted-foreground/0 transition-colors hover:!text-red-600 group-hover:text-muted-foreground"
                          onClick={() => removerEvento(lead.id, e.id)}
                          aria-label="Remover registro"
                          title="Remover do histórico"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
