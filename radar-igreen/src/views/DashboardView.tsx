// Dashboard — duas leituras, duas altitudes:
//   Meu desempenho (o licenciado) · Visão Brasil (a empresa).

import { useState } from "react"
import { BarChart3, Globe2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { ResultadosView } from "./ResultadosView"
import { VisaoBrasilView } from "./VisaoBrasilView"

type AbaDashboard = "meu" | "brasil"

export function DashboardView() {
  const [aba, setAba] = useState<AbaDashboard>("meu")

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold">Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            {aba === "meu" ? "Sua leitura pessoal do mês" : "Como a iGreen está representada no país"}
          </p>
        </div>
        <div className="ml-auto flex rounded-md border bg-background p-0.5" role="group" aria-label="Aba do dashboard">
          <button
            onClick={() => setAba("meu")}
            aria-pressed={aba === "meu"}
            className={cn(
              "flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold",
              aba === "meu" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <BarChart3 className="size-3.5" /> Meu desempenho
          </button>
          <button
            onClick={() => setAba("brasil")}
            aria-pressed={aba === "brasil"}
            className={cn(
              "flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold",
              aba === "brasil" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Globe2 className="size-3.5" /> Visão Brasil
          </button>
        </div>
      </div>

      {aba === "meu" ? <ResultadosView /> : <VisaoBrasilView />}
    </div>
  )
}
