import type { KpisTerritorio } from "@/lib/territorio"

function Kpi({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="rounded-lg border bg-background/95 px-3 py-1.5 shadow-sm backdrop-blur">
      <p className="text-base font-semibold leading-tight tabular-nums">{valor}</p>
      <p className="text-[10px] leading-tight text-muted-foreground">{rotulo}</p>
    </div>
  )
}

// KPI strip — reage ao recorte filtrado em tempo real
export function KpiStrip({ kpis }: { kpis: KpisTerritorio }) {
  return (
    <div className="flex gap-2">
      <Kpi valor={String(kpis.leadsAtivos)} rotulo="leads ativos" />
      <Kpi valor={String(kpis.retornosHoje)} rotulo="retornos hoje" />
      <Kpi
        valor={kpis.pctNegativasComMarca === null ? "—" : `${kpis.pctNegativasComMarca}%`}
        rotulo="negativas c/ marca"
      />
      <Kpi valor={String(kpis.bairrosComSinal)} rotulo="bairros com sinal" />
    </div>
  )
}
