import { useEffect, useMemo, useState } from "react"
import { format } from "date-fns"
import { ArrowLeft, Check, Mic, PartyPopper, Search, Square, ThumbsDown, Undo2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { Lead } from "@/data/types"
import { BAIRROS, MOTIVO_LABEL } from "@/data/types"
import { transcreverVoz, type ExtracaoVoz } from "@/ai"
import { formatMesAno } from "@/lib/leads"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais, dataAcaoCurta, StatusBadge } from "@/components/lead-bits"
import { NegativaForm } from "@/components/NegativaForm"
import { AgendarRetornoForm } from "@/components/AgendarRetornoForm"

type Passo = "lead" | "novo-lead" | "resultado" | "negativa" | "retorno" | "voz-confirma"

export function RegistroRapido() {
  const {
    leads,
    firstUse,
    reduceMotion,
    registroRapidoAberto,
    registroRapidoLeadId,
    registroRapidoBairro,
    fecharRegistroRapido,
    registrarResultado,
    criarLead,
    desfazerUltimo,
  } = useRadar()

  const [passo, setPasso] = useState<Passo>("lead")
  const [leadId, setLeadId] = useState<string | null>(null)
  const [busca, setBusca] = useState("")
  const [novoNome, setNovoNome] = useState("")
  const [novoBairro, setNovoBairro] = useState<string>(BAIRROS[0])
  const [gravando, setGravando] = useState(false)
  const [transcrevendo, setTranscrevendo] = useState(false)
  const [voz, setVoz] = useState<ExtracaoVoz | null>(null)

  const lead = leads.find((l) => l.id === leadId) ?? null

  // reset ao abrir
  useEffect(() => {
    if (registroRapidoAberto) {
      setLeadId(registroRapidoLeadId)
      setPasso(registroRapidoLeadId ? "resultado" : "lead")
      setBusca("")
      setNovoNome("")
      setNovoBairro(registroRapidoBairro ?? BAIRROS[0])
      setVoz(null)
      setGravando(false)
      setTranscrevendo(false)
    }
  }, [registroRapidoAberto, registroRapidoLeadId, registroRapidoBairro])

  const candidatos = useMemo(() => {
    const ativos = (firstUse ? [] : leads).filter((l) => l.status !== "fechado")
    const q = busca.trim().toLowerCase()
    const filtrados = q ? ativos.filter((l) => l.nome.toLowerCase().includes(q) || l.bairro.toLowerCase().includes(q)) : ativos
    return filtrados.slice(0, 6)
  }, [leads, busca, firstUse])

  function fechar() {
    fecharRegistroRapido()
  }

  function concluir(mensagem: string, descricao?: string) {
    toast.success(mensagem, {
      description: descricao,
      icon: <PartyPopper className="size-4" />,
      action: { label: "Desfazer", onClick: desfazerUltimo },
    })
    fechar()
  }

  function garantirLead(): Lead | null {
    if (lead) return lead
    if (novoNome.trim()) {
      return criarLead({ nome: novoNome.trim(), bairro: novoBairro, origem: "porta" })
    }
    return null
  }

  // Voz simulada: gravação fake de 2s → transcrição mock → campos preenchidos
  async function iniciarVoz() {
    setGravando(true)
    await new Promise((r) => setTimeout(r, reduceMotion ? 200 : 2000))
    setGravando(false)
    setTranscrevendo(true)
    const extracao = await transcreverVoz(reduceMotion)
    setTranscrevendo(false)
    setVoz(extracao)
    setPasso("voz-confirma")
  }

  function confirmarVoz() {
    const alvo = garantirLead()
    if (!alvo || !voz) return
    registrarResultado(alvo.id, {
      resultado: voz.resultado,
      motivoNegativa: voz.motivoNegativa,
      concorrente: voz.concorrente,
      vencimentoContrato: voz.vencimentoContrato,
      retorno: voz.retornoData ? { tipo: "visita", data: voz.retornoData, nota: voz.nota } : undefined,
      nota: voz.nota,
      viaVoz: true,
    })
    concluir(
      "Registrado por voz ✓ — atividade contou",
      voz.vencimentoContrato ? "Vencimento anotado: retorno win-back agendado automaticamente." : undefined,
    )
  }

  const podeVoltar = passo !== "lead" && !(passo === "resultado" && registroRapidoLeadId)

  return (
    <Dialog open={registroRapidoAberto} onOpenChange={(a) => !a && fechar()}>
      {/* dimensionado para funcionar também em viewport estreita (momento calçada) */}
      <DialogContent className="sm:max-w-md gap-3">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {podeVoltar && (
              <button
                onClick={() => setPasso(lead || registroRapidoLeadId ? "resultado" : "lead")}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Voltar"
              >
                <ArrowLeft className="size-4" />
              </button>
            )}
            <DialogTitle className="text-base">Registro rápido</DialogTitle>
            <Button
              variant={gravando ? "destructive" : "outline"}
              size="sm"
              className="ml-auto h-8"
              onClick={gravando ? undefined : iniciarVoz}
              disabled={transcrevendo}
            >
              {gravando ? (
                <>
                  <Square className="size-3.5 animate-pulse" /> Gravando…
                </>
              ) : transcrevendo ? (
                "Transcrevendo…"
              ) : (
                <>
                  <Mic className="size-3.5" /> Falar
                </>
              )}
            </Button>
          </div>
          <DialogDescription className="text-xs">
            {passo === "lead" && "Quem você acabou de abordar?"}
            {passo === "novo-lead" && "Novo na hora: só nome e bairro."}
            {passo === "resultado" && lead && `Como foi com ${lead.nome}?`}
            {passo === "resultado" && !lead && novoNome && `Como foi com ${novoNome}?`}
            {passo === "negativa" && "Sem problema — o motivo vira dado útil."}
            {passo === "retorno" && "Quando você volta?"}
            {passo === "voz-confirma" && "Confira o que a IA entendeu (2 toques e pronto)."}
          </DialogDescription>
        </DialogHeader>

        {passo === "lead" && (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                placeholder="Buscar lead…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="h-9 pl-8"
              />
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {candidatos.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setLeadId(l.id)
                    setPasso("resultado")
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md border bg-background px-2.5 py-2 text-left hover:bg-secondary/60"
                >
                  <AvatarIniciais nome={l.nome} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.nome}</p>
                    <p className="text-xs text-muted-foreground">{l.bairro}</p>
                  </div>
                  <StatusBadge status={l.status} />
                </button>
              ))}
              {candidatos.length === 0 && (
                <p className="py-3 text-center text-xs text-muted-foreground">Nenhum lead encontrado.</p>
              )}
            </div>
            <Button variant="outline" className="w-full" onClick={() => setPasso("novo-lead")}>
              <UserPlus className="size-4" /> Novo na hora
            </Button>
          </div>
        )}

        {passo === "novo-lead" && (
          <div className="space-y-3">
            <Input
              autoFocus
              placeholder="Apelido ou nome (ex.: Dona Cleuza)"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              className="h-9"
            />
            <Select value={novoBairro} onValueChange={setNovoBairro}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Bairro" />
              </SelectTrigger>
              <SelectContent>
                {BAIRROS.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button className="w-full" disabled={!novoNome.trim()} onClick={() => setPasso("resultado")}>
              Continuar
            </Button>
          </div>
        )}

        {passo === "resultado" && (
          <div className="grid grid-cols-1 gap-2">
            <Button
              size="lg"
              className="h-14 justify-start gap-3 bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => {
                const alvo = garantirLead()
                if (!alvo) return
                registrarResultado(alvo.id, { resultado: "fechou" })
                concluir("Fechou! 🎉", "Bom momento para pedir indicações na vizinhança.")
              }}
            >
              <Check className="size-5" /> Fechou
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-14 justify-start gap-3"
              onClick={() => setPasso("retorno")}
            >
              <Undo2 className="size-5 text-yellow-600" /> Pediu retorno
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-14 justify-start gap-3"
              onClick={() => setPasso("negativa")}
            >
              <ThumbsDown className="size-5 text-muted-foreground" /> Negativa
            </Button>
          </div>
        )}

        {passo === "retorno" && (
          <AgendarRetornoForm
            compacto
            confirmarLabel="Agendar retorno"
            onConfirm={(acao) => {
              const alvo = garantirLead()
              if (!alvo) return
              registrarResultado(alvo.id, { resultado: "pediu_retorno", retorno: acao })
              concluir("Retorno agendado ✓ — atividade contou")
            }}
          />
        )}

        {passo === "negativa" && (
          <NegativaForm
            onConfirm={(d) => {
              const alvo = garantirLead()
              if (!alvo) return
              registrarResultado(alvo.id, {
                resultado: "negativa",
                motivoNegativa: d.motivo,
                concorrente: d.concorrente,
                vencimentoContrato: d.vencimentoContrato,
              })
              concluir(
                "Negativa registrada ✓ — também é progresso",
                d.vencimentoContrato ? "Vencimento anotado: retorno win-back agendado automaticamente." : undefined,
              )
            }}
          />
        )}

        {passo === "voz-confirma" && voz && (
          <div className="space-y-3">
            <div className="rounded-md border bg-secondary/40 p-3 text-sm italic text-muted-foreground">
              “{voz.transcricao}”
            </div>
            {!lead && !novoNome.trim() && (
              <p className="text-xs text-orange-600">
                Escolha o lead primeiro (voltar) — a IA preencheu o resto.
              </p>
            )}
            <div className="space-y-1.5">
              <CampoExtraido rotulo="Resultado">
                {voz.resultado === "fechou" ? "Fechou" : voz.resultado === "pediu_retorno" ? "Pediu retorno" : "Negativa"}
              </CampoExtraido>
              {voz.motivoNegativa && <CampoExtraido rotulo="Motivo">{MOTIVO_LABEL[voz.motivoNegativa]}</CampoExtraido>}
              {voz.concorrente && <CampoExtraido rotulo="Concorrente">{voz.concorrente}</CampoExtraido>}
              {voz.vencimentoContrato && (
                <CampoExtraido rotulo="Vencimento">{formatMesAno(voz.vencimentoContrato)}</CampoExtraido>
              )}
              {voz.retornoData && <CampoExtraido rotulo="Retorno">{dataAcaoCurta(voz.retornoData)}</CampoExtraido>}
              {voz.nota && <CampoExtraido rotulo="Nota">{voz.nota}</CampoExtraido>}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  if (voz.resultado === "negativa") setPasso("negativa")
                  else if (voz.resultado === "pediu_retorno") setPasso("retorno")
                  else setPasso("resultado")
                }}
              >
                Ajustar
              </Button>
              <Button className="flex-1" disabled={!lead && !novoNome.trim()} onClick={confirmarVoz}>
                <Check className="size-4" /> Confirmar
              </Button>
            </div>
          </div>
        )}

        <p className="text-center text-[11px] text-muted-foreground">
          Registro em menos de 30s · nenhum campo de texto é obrigatório
        </p>
      </DialogContent>
    </Dialog>
  )
}

function CampoExtraido({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-md border border-primary/40 bg-primary/5 px-2.5 py-1.5",
        "ring-1 ring-primary/20", // destaque: preenchido pela IA, aguardando confirmação
      )}
    >
      <span className="text-xs text-muted-foreground">{rotulo}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  )
}

// util local para exibição de datas vindas da voz
export function hojeIso(): string {
  return format(new Date(), "yyyy-MM-dd")
}
