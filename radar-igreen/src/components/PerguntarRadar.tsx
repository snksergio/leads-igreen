// Pergunte ao Radar — perguntas em linguagem natural sobre a carteira
// (IA simulada em src/ai; fachada pronta para plugar API real).

import { useState } from "react"
import { CornerDownLeft, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { perguntarRadar } from "@/ai"
import { useRadar } from "@/store/useRadar"

const SUGESTOES = ["Quem eu visito hoje?", "Como estão meus win-backs?", "Quem está esfriando?", "Qual bairro rende mais?"]

export function PerguntarRadar({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { leads, reduceMotion } = useRadar()
  const [pergunta, setPergunta] = useState("")
  const [resposta, setResposta] = useState<string | null>(null)
  const [pensando, setPensando] = useState(false)

  async function perguntar(texto: string) {
    const q = texto.trim()
    if (!q) return
    setPergunta(q)
    setPensando(true)
    setResposta(null)
    const r = await perguntarRadar(q, leads, reduceMotion)
    setPensando(false)
    setResposta(r)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (!v) {
          setPergunta("")
          setResposta(null)
          setPensando(false)
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-violet-500" /> Pergunte ao Radar
          </DialogTitle>
          <DialogDescription>Sua carteira, em linguagem de gente — respostas com base nos seus registros.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            autoFocus
            placeholder="ex.: quem eu visito hoje?"
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && perguntar(pergunta)}
          />
          <Button onClick={() => perguntar(pergunta)} disabled={!pergunta.trim() || pensando}>
            <CornerDownLeft className="size-4" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUGESTOES.map((s) => (
            <button
              key={s}
              onClick={() => perguntar(s)}
              className="rounded-full border bg-background px-3 py-1 text-xs font-medium hover:bg-secondary/60"
            >
              {s}
            </button>
          ))}
        </div>

        {pensando && (
          <div className="space-y-1.5 rounded-lg border bg-secondary/30 p-3">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
        )}
        {resposta && (
          <div className="rounded-lg border bg-secondary/30 p-3">
            <p className="whitespace-pre-line text-sm leading-relaxed">{resposta}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
