// Checklist de primeiro uso — 4 passos que completam sozinhos pelas ações
// reais. Some quando concluído ou dispensado.

import { CheckCircle2, Circle, Map, X, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useRadar } from "@/store/useRadar"

export function OnboardingChecklist() {
  const { onboarding, dispensarOnboarding, abrirRegistroRapido, setNovoLeadAberto } = useRadar()

  const passos = [
    {
      feito: onboarding.registro,
      titulo: "Faça seu primeiro registro",
      dica: "Atalho R — resultado em menos de 30s",
      acao: () => abrirRegistroRapido(),
      rotulo: "Registrar",
    },
    {
      feito: onboarding.lead,
      titulo: "Cadastre um lead",
      dica: "Só apelido e bairro bastam",
      acao: () => setNovoLeadAberto(true),
      rotulo: "Novo lead",
    },
    {
      feito: onboarding.retorno,
      titulo: "Agende um retorno",
      dica: "No registro, escolha “Pediu retorno”",
    },
    {
      feito: onboarding.mapa,
      titulo: "Explore o Mapa da região",
      dica: "Veja onde o mercado está aberto",
    },
  ]

  const concluidos = passos.filter((p) => p.feito).length
  if (onboarding.dispensado || concluidos === passos.length) return null

  return (
    <div className="rounded-lg border bg-background p-4">
      <div className="flex items-center gap-2">
        <Zap className="size-4 text-primary" />
        <p className="text-sm font-semibold">Comece pelo Radar</p>
        <span className="text-xs text-muted-foreground">
          {concluidos}/{passos.length}
        </span>
        <div className="ml-2 h-1.5 w-24 rounded-full bg-neutral-100">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(concluidos / passos.length) * 100}%` }} />
        </div>
        <button
          className="ml-auto text-muted-foreground hover:text-foreground"
          onClick={dispensarOnboarding}
          aria-label="Dispensar checklist"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        {passos.map((p) => (
          <div
            key={p.titulo}
            className={cn("rounded-lg border p-2.5", p.feito ? "border-emerald-200 bg-emerald-50/50" : "border-dashed")}
          >
            <div className="flex items-start gap-1.5">
              {p.feito ? (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 size-3.5 shrink-0 text-neutral-300" />
              )}
              <div className="min-w-0">
                <p className={cn("text-xs font-medium", p.feito && "text-muted-foreground line-through")}>{p.titulo}</p>
                <p className="text-[10px] text-muted-foreground">
                  {p.titulo.includes("Mapa") && <Map className="mr-0.5 inline size-3" />}
                  {p.dica}
                </p>
              </div>
            </div>
            {!p.feito && p.acao && (
              <Button size="sm" variant="outline" className="mt-1.5 h-6 w-full text-[11px]" onClick={p.acao}>
                {p.rotulo}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
