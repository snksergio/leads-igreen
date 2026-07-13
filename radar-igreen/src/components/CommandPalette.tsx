// Command palette (Ctrl+K) — buscar lead, navegar e agir sem tirar a mão do
// teclado (padrão Attio).

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { BarChart3, List, Map, Plus, Sparkles, Users, Zap } from "lucide-react"
import { STATUS_LABEL } from "@/data/types"
import { useRadar } from "@/store/useRadar"
import { AvatarIniciais } from "@/components/lead-bits"

export type TelaPalette = "leads" | "fila" | "mapav3" | "resultados"

export function CommandPalette({
  open,
  onOpenChange,
  onNavegar,
  onPerguntar,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onNavegar: (tela: TelaPalette) => void
  onPerguntar: () => void
}) {
  const { leads, firstUse, abrirRegistroRapido, setNovoLeadAberto, abrirDetalhe } = useRadar()
  const visiveis = firstUse ? [] : leads

  function executar(fn: () => void) {
    onOpenChange(false)
    fn()
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Comandos" description="Busque leads, navegue ou aja">
      <CommandInput placeholder="Buscar lead, tela ou ação… (Ctrl+K)" />
      <CommandList>
        <CommandEmpty>Nada encontrado.</CommandEmpty>

        <CommandGroup heading="Ações">
          <CommandItem value="registro rapido registrar abordagem" onSelect={() => executar(() => abrirRegistroRapido())}>
            <Zap className="size-4" /> Registro rápido
            <kbd className="ml-auto rounded bg-secondary px-1.5 text-[10px] font-mono">R</kbd>
          </CommandItem>
          <CommandItem value="novo lead cadastrar" onSelect={() => executar(() => setNovoLeadAberto(true))}>
            <Plus className="size-4" /> Novo lead
          </CommandItem>
          <CommandItem value="perguntar radar ia pergunta" onSelect={() => executar(onPerguntar)}>
            <Sparkles className="size-4" /> Pergunte ao Radar
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Ir para">
          <CommandItem value="meus leads tabela kanban carteira" onSelect={() => executar(() => onNavegar("leads"))}>
            <Users className="size-4" /> Meus leads
          </CommandItem>
          <CommandItem value="meu dia agenda retornos compromissos" onSelect={() => executar(() => onNavegar("fila"))}>
            <List className="size-4" /> Meu dia
          </CommandItem>
          <CommandItem value="mapa regiao territorio mercado" onSelect={() => executar(() => onNavegar("mapav3"))}>
            <Map className="size-4" /> Mapa da região
          </CommandItem>
          <CommandItem value="dashboard resultados funil conversao brasil visao" onSelect={() => executar(() => onNavegar("resultados"))}>
            <BarChart3 className="size-4" /> Dashboard
          </CommandItem>
        </CommandGroup>

        {visiveis.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Leads">
              {visiveis.map((l) => (
                <CommandItem
                  key={l.id}
                  value={`${l.nome} ${l.bairro} ${l.telefone ?? ""}`}
                  onSelect={() => executar(() => abrirDetalhe(l.id))}
                >
                  <AvatarIniciais nome={l.nome} className="size-5" />
                  <span className="truncate">{l.nome}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    {l.bairro} · {STATUS_LABEL[l.status]}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  )
}
