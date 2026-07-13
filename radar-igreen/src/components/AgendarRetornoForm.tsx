import { useState } from "react"
import { addDays, format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ProximaAcao, TipoAcao } from "@/data/types"
import { TIPO_ACAO_LABEL } from "@/data/types"

const CHIPS_DATA = [
  { label: "Hoje à tarde", dias: 0 },
  { label: "Amanhã", dias: 1 },
  { label: "Esta semana", dias: 3 },
] as const

export function AgendarRetornoForm({
  onConfirm,
  confirmarLabel = "Agendar",
  compacto = false,
}: {
  onConfirm: (acao: ProximaAcao) => void
  confirmarLabel?: string
  compacto?: boolean
}) {
  const [data, setData] = useState<string | null>(format(addDays(new Date(), 1), "yyyy-MM-dd"))
  const [chipAtivo, setChipAtivo] = useState<number | "escolher">(1)
  const [tipo, setTipo] = useState<TipoAcao>("visita")
  const [nota, setNota] = useState("")

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Quando</p>
        <div className="flex flex-wrap gap-1.5">
          {CHIPS_DATA.map((c, i) => (
            <button
              key={c.label}
              type="button"
              onClick={() => {
                setChipAtivo(i)
                setData(format(addDays(new Date(), c.dias), "yyyy-MM-dd"))
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                chipAtivo === i ? "border-primary bg-primary text-primary-foreground" : "bg-background",
              )}
            >
              {c.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setChipAtivo("escolher")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium",
              chipAtivo === "escolher" ? "border-primary bg-primary text-primary-foreground" : "bg-background",
            )}
          >
            Escolher…
          </button>
        </div>
        {chipAtivo === "escolher" && (
          <Input
            type="date"
            className="mt-2 h-8 w-40 text-sm"
            min={format(new Date(), "yyyy-MM-dd")}
            value={data ?? ""}
            onChange={(e) => setData(e.target.value || null)}
          />
        )}
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Como</p>
        <div className="flex gap-1.5">
          {(Object.keys(TIPO_ACAO_LABEL) as TipoAcao[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipo(t)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                tipo === t ? "border-primary bg-primary text-primary-foreground" : "bg-background",
              )}
            >
              {TIPO_ACAO_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {!compacto && (
        <Input
          placeholder="Nota opcional (ex.: levar simulação)"
          className="h-8 text-sm"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      )}

      <Button
        size="sm"
        className="w-full"
        disabled={!data}
        onClick={() => data && onConfirm({ tipo, data, nota: nota.trim() || undefined })}
      >
        {confirmarLabel}
      </Button>
    </div>
  )
}
