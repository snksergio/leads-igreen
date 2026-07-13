import { useEffect, useState } from "react"
import { BarChart3, List, Map, MoreVertical, Plus, Sparkles, Users, Zap } from "lucide-react"
import { Toaster } from "sonner"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useRadar } from "@/store/useRadar"
import { LeadsView } from "@/views/LeadsView"
import { MeuDiaView } from "@/views/MeuDiaView"
import { DashboardView } from "@/views/DashboardView"
import { MapaView } from "@/views/MapaView"
import { MapaV2 } from "@/views/MapaV2"
import { MapaV3 } from "@/views/MapaV3"
import { CommandPalette } from "@/components/CommandPalette"
import { PerguntarRadar } from "@/components/PerguntarRadar"
import { RegistroRapido } from "@/components/RegistroRapido"
import { NovoLeadDialog } from "@/components/NovoLeadDialog"
import { LeadDetalhe } from "@/components/LeadDetalhe"

type Tela = "leads" | "fila" | "mapa" | "mapav2" | "mapav3" | "resultados"

const TELAS: { id: Tela; label: string; icon: typeof List }[] = [
  { id: "leads", label: "Meus leads", icon: Users },
  // "Fila de retornos" evoluiu para "Meu dia" (agenda de execução) — FilaView mantida no código
  { id: "fila", label: "Meu dia", icon: List },
  // v1 ("mapa") e v2 ("mapav2") ocultos do menu — código mantido; o v3 é o mapa padrão
  { id: "mapav3", label: "Mapa da região", icon: Map },
  { id: "resultados", label: "Dashboard", icon: BarChart3 },
]

export default function App() {
  const [tela, setTela] = useState<Tela>("leads")
  const [paletteAberta, setPaletteAberta] = useState(false)
  const [perguntarAberto, setPerguntarAberto] = useState(false)
  const {
    carregando,
    terminarCarregamento,
    abrirRegistroRapido,
    setNovoLeadAberto,
    firstUse,
    setFirstUse,
    reduceMotion,
    setReduceMotion,
    resetSeed,
    leads,
    marcarOnboarding,
  } = useRadar()

  // visitar o mapa completa o passo do checklist de primeiro uso
  useEffect(() => {
    if (tela === "mapav3" || tela === "mapa" || tela === "mapav2") marcarOnboarding("mapa")
  }, [tela, marcarOnboarding])

  // Carregamento inicial fake (skeletons)
  useEffect(() => {
    const t = setTimeout(terminarCarregamento, reduceMotion ? 80 : 650)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Atalhos globais: R abre o Registro rápido · Ctrl/Cmd+K abre a paleta
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteAberta((v) => !v)
        return
      }
      const alvo = e.target as HTMLElement
      if (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable) return
      if (e.key.toLowerCase() === "r" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        abrirRegistroRapido()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [abrirRegistroRapido])

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-neutral-50 flex flex-col">
        <header className="sticky top-0 z-40 border-b bg-background">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-6 px-4">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Zap className="size-4" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold">Radar</div>
                <div className="text-[10px] text-muted-foreground -mt-0.5">iGreen · visão do licenciado</div>
              </div>
            </div>

            <nav className="flex items-center gap-1" aria-label="Telas">
              {TELAS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTela(t.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    tela === t.id
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setPerguntarAberto(true)}
                title="Pergunte ao Radar (ou Ctrl+K)"
              >
                <Sparkles className="size-4 text-violet-500" /> Perguntar
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNovoLeadAberto(true)}>
                <Plus className="size-4" /> Novo lead
              </Button>
              <Button size="sm" onClick={() => abrirRegistroRapido()}>
                <Zap className="size-4" /> Registro rápido
                <kbd className="ml-1 rounded bg-primary-foreground/15 px-1 text-[10px] font-mono">R</kbd>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Menu de desenvolvimento">
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Protótipo · menu dev
                  </DropdownMenuLabel>
                  <DropdownMenuCheckboxItem checked={firstUse} onCheckedChange={setFirstUse}>
                    Simular primeiro uso
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem checked={reduceMotion} onCheckedChange={setReduceMotion}>
                    Reduzir animações
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={resetSeed}>Resetar dados de demonstração</DropdownMenuItem>
                  <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
                    {leads.length} leads em memória · localStorage
                  </DropdownMenuLabel>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className={tela === "mapa" || tela === "mapav2" || tela === "mapav3" ? "flex-1" : "mx-auto w-full max-w-[1440px] flex-1 px-4 py-4"}>
          {tela === "leads" && <LeadsView carregando={carregando} />}
          {tela === "fila" && <MeuDiaView />}
          {tela === "mapa" && <MapaView />}
          {tela === "mapav2" && <MapaV2 />}
          {tela === "mapav3" && <MapaV3 />}
          {tela === "resultados" && <DashboardView />}
        </main>

        <CommandPalette
          open={paletteAberta}
          onOpenChange={setPaletteAberta}
          onNavegar={(t) => setTela(t)}
          onPerguntar={() => setPerguntarAberto(true)}
        />
        <PerguntarRadar open={perguntarAberto} onOpenChange={setPerguntarAberto} />
        <RegistroRapido />
        <NovoLeadDialog />
        <LeadDetalhe />
        <Toaster position="bottom-right" richColors closeButton />
      </div>
    </TooltipProvider>
  )
}
