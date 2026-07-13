// Meus resultados — a leitura PESSOAL do trabalho (o mapa é a leitura do
// território). Quatro blocos fixos, zero configuração (anti-dashboard-builder):
// funil da carteira · conversão por origem · motivos de negativa · atividade.

import { useMemo } from "react"
import { differenceInCalendarDays, format, parseISO, startOfMonth } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CheckCircle2, Sparkles, Tent, ThumbsDown, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MotivoNegativa, Origem } from "@/data/types"
import { MOTIVO_LABEL, ORIGEM_LABEL } from "@/data/types"
import { useRadar } from "@/store/useRadar"

const fmtPct = (n: number) => `${Math.round(n * 100)}%`

function Bloco({ titulo, children, nota }: { titulo: string; children: React.ReactNode; nota?: string }) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <h3 className="mb-3 text-sm font-semibold">{titulo}</h3>
      {children}
      {nota && <p className="mt-3 text-[11px] text-muted-foreground">{nota}</p>}
    </div>
  )
}

export function ResultadosView() {
  const { leads, firstUse } = useRadar()
  const base = firstUse ? [] : leads

  const r = useMemo(() => {
    const inicioMes = startOfMonth(new Date())
    const eventos = base.flatMap((l) => l.eventos)
    const eventosMes = eventos.filter((e) => parseISO(e.data) >= inicioMes)

    // atividade do mês
    const abordagensMes = eventosMes.filter((e) => ["abordagem", "voz", "retorno_cumprido"].includes(e.tipo)).length
    const fechamentosMes = eventosMes.filter((e) => e.resultado === "fechou").length
    const negativasMes = eventosMes.filter((e) => e.resultado === "negativa").length
    const negativasComMarcaMes = base.filter(
      (l) => l.motivoNegativa === "ja_tem_concorrente" && l.concorrente,
    ).length
    const negativasTotal = base.filter((l) => l.motivoNegativa).length

    // funil da carteira (estados alcançados)
    const total = base.length
    const conversou = base.filter((l) => l.status !== "novo").length
    const agendou = base.filter((l) => ["retorno", "fechado"].includes(l.status) || l.proximaAcao).length
    const fechou = base.filter((l) => l.status === "fechado").length

    // conversão por origem
    const origens = (Object.keys(ORIGEM_LABEL) as Origem[]).map((o) => {
      const doGrupo = base.filter((l) => l.origem === o)
      const fechados = doGrupo.filter((l) => l.status === "fechado").length
      return { origem: o, total: doGrupo.length, fechados, taxa: doGrupo.length ? fechados / doGrupo.length : 0 }
    })
    const maxTaxa = Math.max(0.01, ...origens.map((x) => x.taxa))

    // motivos de negativa (top 3)
    const motivos = new Map<MotivoNegativa, number>()
    for (const l of base) if (l.motivoNegativa) motivos.set(l.motivoNegativa, (motivos.get(l.motivoNegativa) ?? 0) + 1)
    const topMotivos = [...motivos.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
    const maxMotivo = Math.max(1, ...topMotivos.map(([, n]) => n))

    // atividade — 8 semanas
    const semanas = Array.from({ length: 8 }, () => 0)
    for (const e of eventos) {
      const idx = Math.floor(differenceInCalendarDays(new Date(), parseISO(e.data)) / 7)
      if (idx >= 0 && idx < 8) semanas[7 - idx]++
    }
    const maxSemana = Math.max(1, ...semanas)

    return {
      abordagensMes,
      fechamentosMes,
      negativasMes,
      pctNegativasComMarca: negativasTotal ? negativasComMarcaMes / negativasTotal : null,
      funil: [
        { rotulo: "Na carteira", n: total },
        { rotulo: "Conversaram", n: conversou },
        { rotulo: "Com ação agendada", n: agendou },
        { rotulo: "Fecharam", n: fechou },
      ],
      taxaFunil: total ? fechou / total : 0,
      origens,
      maxTaxa,
      topMotivos,
      maxMotivo,
      semanas,
      maxSemana,
    }
  }, [base])

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium capitalize text-muted-foreground">
        {format(new Date(), "MMMM 'de' yyyy", { locale: ptBR })}
      </p>

      {/* placar do mês */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { rotulo: "Abordagens no mês", valor: String(r.abordagensMes), icone: TrendingUp, cor: "text-foreground" },
          { rotulo: "Fechamentos", valor: String(r.fechamentosMes), icone: CheckCircle2, cor: "text-emerald-700" },
          { rotulo: "Negativas registradas", valor: String(r.negativasMes), icone: ThumbsDown, cor: "text-foreground" },
          {
            rotulo: "Negativas c/ marca",
            valor: r.pctNegativasComMarca === null ? "—" : fmtPct(r.pctNegativasComMarca),
            icone: Sparkles,
            cor: "text-violet-700",
          },
        ].map((k) => (
          <div key={k.rotulo} className="rounded-lg border bg-background px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">{k.rotulo}</p>
            <p className={cn("flex items-center gap-1.5 text-xl font-bold tabular-nums", k.cor)}>
              <k.icone className="size-4" /> {k.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* funil */}
        <Bloco
          titulo="Funil da carteira"
          nota={`Conversão ponta a ponta: ${fmtPct(r.taxaFunil)}. Negativa registrada também é funil andando — vira dado e win-back.`}
        >
          <div className="space-y-2">
            {r.funil.map((etapa, i) => {
              const pct = r.funil[0].n ? etapa.n / r.funil[0].n : 0
              return (
                <div key={etapa.rotulo}>
                  <div className="mb-0.5 flex justify-between text-xs">
                    <span className="font-medium">{etapa.rotulo}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {etapa.n} {i > 0 && `· ${fmtPct(pct)}`}
                    </span>
                  </div>
                  <div className="h-5 rounded bg-neutral-100">
                    <div
                      className={cn("flex h-full items-center rounded px-1.5", i === 3 ? "bg-emerald-600" : "bg-neutral-800")}
                      style={{ width: `${Math.max(pct * 100, 3)}%`, opacity: 1 - i * 0.14 }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Bloco>

        {/* conversão por origem */}
        <Bloco
          titulo="Conversão por origem"
          nota="Onde vale investir o tempo: compare feirão × porta a porta × indicação."
        >
          <div className="space-y-2.5">
            {r.origens.map((o) => (
              <div key={o.origem}>
                <div className="mb-0.5 flex items-baseline justify-between text-xs">
                  <span className="font-medium">
                    {o.origem === "feirao" && <Tent className="mr-1 inline size-3 text-amber-600" />}
                    {ORIGEM_LABEL[o.origem]}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {o.fechados}/{o.total} · <strong className="text-foreground">{fmtPct(o.taxa)}</strong>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-100">
                  <div
                    className={cn("h-full rounded-full", o.origem === "feirao" ? "bg-amber-500" : "bg-emerald-600")}
                    style={{ width: `${(o.taxa / r.maxTaxa) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Bloco>

        {/* motivos de negativa */}
        <Bloco
          titulo="Por que dizem não"
          nota="O top 1 é o argumento a treinar. “Já tem concorrente” com vencimento anotado vira win-back automático."
        >
          {r.topMotivos.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhuma negativa registrada ainda.</p>
          ) : (
            <div className="space-y-2.5">
              {r.topMotivos.map(([motivo, n], i) => (
                <div key={motivo}>
                  <div className="mb-0.5 flex justify-between text-xs">
                    <span className="font-medium">
                      {i + 1}º · {MOTIVO_LABEL[motivo]}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{n}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-neutral-100">
                    <div className="h-full rounded-full bg-neutral-500" style={{ width: `${(n / r.maxMotivo) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Bloco>

        {/* atividade 8 semanas */}
        <Bloco titulo="Atividade · 8 semanas" nota="Registros de qualquer tipo por semana — constância vale mais que pico.">
          <div className="flex h-28 items-end gap-1.5">
            {r.semanas.map((n, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] tabular-nums text-muted-foreground">{n}</span>
                <div
                  className={cn("w-full rounded-sm", i === 7 ? "bg-emerald-600" : "bg-neutral-300")}
                  style={{ height: `${Math.max((n / r.maxSemana) * 100, 4)}%` }}
                  title={`${n} registros`}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            <span>há 8 semanas</span>
            <span>esta semana</span>
          </div>
        </Bloco>
      </div>

      <p className="pb-4 text-xs text-muted-foreground">
        Leituras fixas, calculadas dos seus registros — sem configuração. A leitura do território está no{" "}
        <strong>Mapa da região</strong>.
      </p>
    </div>
  )
}
