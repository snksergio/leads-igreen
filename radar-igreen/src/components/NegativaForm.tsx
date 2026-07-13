import { useState } from "react"
import { HelpCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { Concorrente, MotivoNegativa } from "@/data/types"
import { CONCORRENTES, MOTIVO_LABEL, MOTIVOS } from "@/data/types"

export interface DadosNegativa {
  motivo: MotivoNegativa
  concorrente?: Concorrente
  vencimentoContrato?: string // YYYY-MM
}

export function NegativaForm({
  onConfirm,
  confirmarLabel = "Registrar negativa",
  valorInicial,
}: {
  onConfirm: (dados: DadosNegativa) => void
  confirmarLabel?: string
  valorInicial?: Partial<DadosNegativa>
}) {
  const [motivo, setMotivo] = useState<MotivoNegativa | null>(valorInicial?.motivo ?? null)
  const [concorrente, setConcorrente] = useState<Concorrente | null>(valorInicial?.concorrente ?? null)
  const [vencimento, setVencimento] = useState<string>(valorInicial?.vencimentoContrato ?? "")
  const [naoSeiVencimento, setNaoSeiVencimento] = useState(false)

  const precisaConcorrente = motivo === "ja_tem_concorrente"
  const pronto = motivo !== null && (!precisaConcorrente || concorrente !== null)

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Qual foi o motivo?</p>
        <div className="flex flex-wrap gap-1.5">
          {MOTIVOS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMotivo(m)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium",
                motivo === m ? "border-primary bg-primary text-primary-foreground" : "bg-background",
              )}
            >
              {MOTIVO_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {precisaConcorrente && (
        <>
          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <p className="text-xs font-medium text-muted-foreground">Qual concorrente?</p>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Onde ver na conta de luz"
                  >
                    <HelpCircle className="size-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-72 text-xs" side="top">
                  <p className="font-medium mb-1">Onde ver na conta de luz</p>
                  <p className="text-muted-foreground">
                    Na fatura da CEMIG, procure a seção <strong>“Informações de compensação”</strong> (geralmente no
                    verso ou no rodapé): o nome da geradora que aparece ali é a marca do concorrente.
                  </p>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CONCORRENTES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setConcorrente(c)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium",
                    concorrente === c ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Quando vence o contrato? <span className="font-normal">(opcional — vira retorno win-back)</span>
            </p>
            <div className="flex items-center gap-2">
              <Input
                type="month"
                className="h-8 w-40 text-sm"
                value={vencimento}
                disabled={naoSeiVencimento}
                onChange={(e) => setVencimento(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  setNaoSeiVencimento(!naoSeiVencimento)
                  if (!naoSeiVencimento) setVencimento("")
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium",
                  naoSeiVencimento ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                )}
              >
                Não sei
              </button>
            </div>
          </div>
        </>
      )}

      <Button
        size="sm"
        className="w-full"
        disabled={!pronto}
        onClick={() =>
          motivo &&
          onConfirm({
            motivo,
            concorrente: precisaConcorrente ? (concorrente ?? undefined) : undefined,
            vencimentoContrato: precisaConcorrente && !naoSeiVencimento && vencimento ? vencimento : undefined,
          })
        }
      >
        {confirmarLabel}
      </Button>
    </div>
  )
}
