import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, LocateFixed } from "lucide-react"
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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { Origem } from "@/data/types"
import { BAIRROS, ORIGEM_LABEL } from "@/data/types"
import { useRadar } from "@/store/useRadar"

export function NovoLeadDialog() {
  const { novoLeadAberto, setNovoLeadAberto, criarLead, abrirDetalhe, leads } = useRadar()
  const [nome, setNome] = useState("")
  const [bairro, setBairro] = useState<string>(BAIRROS[0])
  const [endereco, setEndereco] = useState("")
  const [telefone, setTelefone] = useState("")
  const [origem, setOrigem] = useState<Origem>("porta")

  useEffect(() => {
    if (novoLeadAberto) {
      setNome("")
      setEndereco("")
      setTelefone("")
      setOrigem("porta")
    }
  }, [novoLeadAberto])

  // Anti-duplicado: nome parecido, mesmo telefone ou mesmo endereço já na base
  const similares = useMemo(() => {
    const n = nome.trim().toLowerCase()
    const tel = telefone.replace(/\D/g, "")
    const end = endereco.trim().toLowerCase()
    if (n.length < 3 && tel.length < 8 && end.length < 5) return []
    return leads
      .filter((l) => {
        const ln = l.nome.toLowerCase()
        const lt = (l.telefone ?? "").replace(/\D/g, "")
        const le = (l.endereco ?? "").toLowerCase()
        return (
          (n.length >= 3 && (ln.includes(n) || n.includes(ln))) ||
          (tel.length >= 8 && lt.length >= 8 && lt === tel) ||
          (end.length >= 5 && le.length >= 5 && le === end)
        )
      })
      .slice(0, 2)
  }, [nome, telefone, endereco, leads])

  function usarLocalizacao() {
    // mock: no produto real viria do GPS do aparelho
    setEndereco("Localização atual (GPS) — Rua das Acácias, alt. nº 210")
    toast.info("Localização capturada (simulada)")
  }

  return (
    <Dialog open={novoLeadAberto} onOpenChange={setNovoLeadAberto}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo lead</DialogTitle>
          <DialogDescription>Só o apelido e o bairro bastam — o resto é opcional.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="nl-nome">Apelido ou nome</Label>
            <Input
              id="nl-nome"
              autoFocus
              placeholder="ex.: Dona Cleuza, Carlão da Oficina"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Bairro</Label>
            <Select value={bairro} onValueChange={setBairro}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BAIRROS.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nl-endereco">
              Endereço <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <div className="flex gap-2">
              <Input
                id="nl-endereco"
                placeholder="Rua e número"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
              />
              <Button type="button" variant="outline" size="icon" onClick={usarLocalizacao} title="Usar minha localização">
                <LocateFixed className="size-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nl-telefone">
              Telefone <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="nl-telefone"
              placeholder="34 9…"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Origem</Label>
            <div className="flex gap-1.5">
              {(Object.keys(ORIGEM_LABEL) as Origem[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOrigem(o)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium",
                    origem === o ? "border-primary bg-primary text-primary-foreground" : "bg-background",
                  )}
                >
                  {ORIGEM_LABEL[o]}
                </button>
              ))}
            </div>
          </div>

          {similares.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <AlertTriangle className="size-3.5" /> Essa porta pode já ter registro
              </p>
              <div className="mt-1.5 space-y-1">
                {similares.map((l) => (
                  <div key={l.id} className="flex items-center gap-2 text-xs text-amber-800">
                    <span className="min-w-0 flex-1 truncate">
                      <strong>{l.nome}</strong> · {l.bairro}
                      {l.telefone ? ` · ${l.telefone}` : ""}
                    </span>
                    <button
                      className="shrink-0 font-semibold underline-offset-2 hover:underline"
                      onClick={() => {
                        setNovoLeadAberto(false)
                        abrirDetalhe(l.id)
                      }}
                    >
                      Abrir existente
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            className="w-full"
            variant={similares.length > 0 ? "outline" : "default"}
            disabled={!nome.trim()}
            onClick={() => {
              const lead = criarLead({
                nome: nome.trim(),
                bairro,
                endereco: endereco.trim() || undefined,
                telefone: telefone.trim() || undefined,
                origem,
              })
              setNovoLeadAberto(false)
              toast.success(`${lead.nome} adicionado à carteira`, {
                action: { label: "Abrir", onClick: () => abrirDetalhe(lead.id) },
              })
            }}
          >
            {similares.length > 0 ? "Cadastrar mesmo assim" : "Adicionar lead"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
