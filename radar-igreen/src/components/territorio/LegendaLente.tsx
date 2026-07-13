import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { STATUS_LABEL } from "@/data/types"
import { STATUS_PIN } from "@/lib/leads"
import { ESTADO_DOMINIO_COR, ESTADO_DOMINIO_LABEL, OPORTUNIDADE_COR } from "@/lib/tokens"
import { useTerritorio } from "@/store/useTerritorio"
import type { EstadoDominio } from "@/lib/tokens"

// Legenda sempre visível — muda com a lente
export function LegendaLente() {
  const { lente, camadaRede, camadaZona, setCamadaRede, setCamadaZona } = useTerritorio()

  return (
    <div className="w-56 rounded-lg border bg-background/95 p-3 shadow-md backdrop-blur">
      {lente === "dominio" && (
        <>
          <p className="mb-2 text-xs font-semibold">Estado competitivo</p>
          <div className="space-y-1.5">
            {(Object.keys(ESTADO_DOMINIO_LABEL) as EstadoDominio[]).map((e) => (
              <div key={e} className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span
                  className="size-3 rounded-sm border"
                  style={{
                    background: ESTADO_DOMINIO_COR[e],
                    opacity: 0.55,
                    borderStyle: e === "pouco_dado" ? "dashed" : "solid",
                    borderColor: ESTADO_DOMINIO_COR[e],
                  }}
                />
                {ESTADO_DOMINIO_LABEL[e]}
              </div>
            ))}
          </div>
          <p className="mt-2 border-t pt-2 text-[10px] leading-snug text-muted-foreground">
            Concorrência inferida de registros de campo agregados. Nunca identifica clientes.
          </p>
        </>
      )}

      {lente === "oportunidade" && (
        <>
          <p className="mb-2 text-xs font-semibold">Score de oportunidade</p>
          <div
            className="h-2.5 w-full rounded-full"
            style={{ background: `linear-gradient(to right, ${OPORTUNIDADE_COR}14, ${OPORTUNIDADE_COR}99)` }}
          />
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            <span>baixo</span>
            <span>alto</span>
          </div>
          <p className="mt-2 border-t pt-2 text-[10px] leading-snug text-muted-foreground">
            Potencial de UCs (ANEEL) × baixa cobertura de registros. Borda tracejada = top 2.
          </p>
        </>
      )}

      {lente === "operacao" && (
        <>
          <p className="mb-2 text-xs font-semibold">Status dos leads</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            {(Object.entries(STATUS_PIN) as [keyof typeof STATUS_PIN, string][]).map(([s, cor]) => (
              <span key={s} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="size-2.5 rounded-full border border-white shadow" style={{ background: cor }} />
                {STATUS_LABEL[s]}
              </span>
            ))}
          </div>
          <div className="mt-2 space-y-1.5 border-t pt-2">
            <div className="flex items-center gap-2">
              <Checkbox id="lg-rede" checked={camadaRede} onCheckedChange={(v) => setCamadaRede(Boolean(v))} />
              <Label htmlFor="lg-rede" className="text-[11px] font-normal">
                Já abordado pela rede (30 dias)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="lg-zona" checked={camadaZona} onCheckedChange={(v) => setCamadaZona(Boolean(v))} />
              <Label htmlFor="lg-zona" className="text-[11px] font-normal">
                Zona quente
              </Label>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
