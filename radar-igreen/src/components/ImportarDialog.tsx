// Importação de planilha (CSV) com mapeamento de colunas e validação de
// duplicados — arquivo ou colar direto. Duplicado (nome/telefone) é ignorado.

import { useMemo, useRef, useState } from "react"
import { ArrowLeft, FileSpreadsheet, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Origem } from "@/data/types"
import { useRadar, type LinhaImportacao } from "@/store/useRadar"

type Campo = "nome" | "telefone" | "bairro" | "endereco" | "cidade" | "uf" | "origem"

const CAMPOS: { campo: Campo; rotulo: string; obrigatorio?: boolean; pistas: string[] }[] = [
  { campo: "nome", rotulo: "Nome", obrigatorio: true, pistas: ["nome", "name", "cliente", "lead"] },
  { campo: "telefone", rotulo: "Telefone", pistas: ["telefone", "fone", "celular", "whatsapp", "phone"] },
  { campo: "bairro", rotulo: "Bairro", pistas: ["bairro"] },
  { campo: "endereco", rotulo: "Endereço", pistas: ["endereco", "endereço", "rua", "logradouro"] },
  { campo: "cidade", rotulo: "Cidade", pistas: ["cidade", "municipio", "município"] },
  { campo: "uf", rotulo: "UF", pistas: ["uf", "estado"] },
  { campo: "origem", rotulo: "Origem", pistas: ["origem", "fonte", "source"] },
]

function parseCsv(texto: string): { headers: string[]; linhas: string[][] } {
  const linhasBrutas = texto.trim().split(/\r?\n/).filter((l) => l.trim())
  if (!linhasBrutas.length) return { headers: [], linhas: [] }
  const delim = (linhasBrutas[0].match(/;/g)?.length ?? 0) >= (linhasBrutas[0].match(/,/g)?.length ?? 0) ? ";" : ","
  const dividir = (l: string) => l.split(delim).map((c) => c.trim().replace(/^"(.*)"$/, "$1"))
  return { headers: dividir(linhasBrutas[0]), linhas: linhasBrutas.slice(1).map(dividir) }
}

function normalizarOrigem(v: string): Origem | undefined {
  const s = v.toLowerCase()
  if (s.includes("feir")) return "feirao"
  if (s.includes("indic")) return "indicacao"
  if (s.includes("event")) return "evento"
  if (s.includes("porta")) return "porta"
  return undefined
}

export function ImportarDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { leads, importarLeads } = useRadar()
  const arquivoRef = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState("")
  const [etapa, setEtapa] = useState<"entrada" | "mapear">("entrada")
  const [dados, setDados] = useState<{ headers: string[]; linhas: string[][] }>({ headers: [], linhas: [] })
  const [mapa, setMapa] = useState<Record<Campo, string>>({} as Record<Campo, string>)

  function reset() {
    setTexto("")
    setEtapa("entrada")
    setDados({ headers: [], linhas: [] })
  }

  function lerArquivo(f: File) {
    const reader = new FileReader()
    reader.onload = () => setTexto(String(reader.result ?? ""))
    reader.readAsText(f, "utf-8")
  }

  function continuar() {
    const parsed = parseCsv(texto)
    if (parsed.headers.length < 1 || parsed.linhas.length < 1) {
      toast.error("Não consegui ler o conteúdo — confira se a primeira linha tem os títulos das colunas.")
      return
    }
    // auto-mapeia pelas pistas do cabeçalho
    const novoMapa = {} as Record<Campo, string>
    for (const c of CAMPOS) {
      const idx = parsed.headers.findIndex((h) => c.pistas.some((p) => h.toLowerCase().includes(p)))
      novoMapa[c.campo] = idx >= 0 ? String(idx) : "-1"
    }
    setDados(parsed)
    setMapa(novoMapa)
    setEtapa("mapear")
  }

  const previa = useMemo(() => {
    if (etapa !== "mapear") return { linhas: [] as LinhaImportacao[], semNome: 0, duplicados: 0 }
    const idx = (c: Campo) => Number(mapa[c] ?? "-1")
    const nomes = new Set(leads.map((l) => l.nome.trim().toLowerCase()))
    const fones = new Set(leads.map((l) => (l.telefone ?? "").replace(/\D/g, "")).filter((t) => t.length >= 8))
    let semNome = 0
    let duplicados = 0
    const linhas: LinhaImportacao[] = []
    for (const linha of dados.linhas) {
      const pegar = (c: Campo) => (idx(c) >= 0 ? (linha[idx(c)] ?? "").trim() : "")
      const nome = pegar("nome")
      if (!nome) {
        semNome++
        continue
      }
      const fone = pegar("telefone").replace(/\D/g, "")
      if (nomes.has(nome.toLowerCase()) || (fone.length >= 8 && fones.has(fone))) duplicados++
      linhas.push({
        nome,
        telefone: pegar("telefone") || undefined,
        bairro: pegar("bairro") || undefined,
        endereco: pegar("endereco") || undefined,
        cidade: pegar("cidade") || undefined,
        uf: pegar("uf") || undefined,
        origem: normalizarOrigem(pegar("origem")),
      })
    }
    return { linhas, semNome, duplicados }
  }, [etapa, mapa, dados, leads])

  function importar() {
    const r = importarLeads(previa.linhas)
    toast.success(`${r.importados} lead(s) importado(s)`, {
      description: r.duplicados ? `${r.duplicados} duplicado(s) ignorado(s) (nome ou telefone já na carteira).` : undefined,
    })
    onOpenChange(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (!v) reset()
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-4" /> Importar leads
          </DialogTitle>
          <DialogDescription>
            {etapa === "entrada"
              ? "Envie um CSV (ou cole o conteúdo). A primeira linha deve ter os títulos das colunas."
              : "Confira o mapeamento das colunas — duplicados serão ignorados."}
          </DialogDescription>
        </DialogHeader>

        {etapa === "entrada" && (
          <div className="space-y-3">
            <input
              ref={arquivoRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && lerArquivo(e.target.files[0])}
            />
            <Button variant="outline" className="w-full" onClick={() => arquivoRef.current?.click()}>
              <Upload className="size-4" /> Escolher arquivo (.csv)
            </Button>
            <div className="relative">
              <p className="mb-1 text-xs text-muted-foreground">ou cole o conteúdo:</p>
              <textarea
                className="min-h-32 w-full resize-none rounded-md border bg-transparent px-3 py-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                placeholder={"nome;telefone;bairro;origem\nDona Maria;34 99999-0000;Santa Mônica;porta"}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </div>
            <Button className="w-full" disabled={!texto.trim()} onClick={continuar}>
              Continuar
            </Button>
          </div>
        )}

        {etapa === "mapear" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CAMPOS.map((c) => (
                <div key={c.campo} className="space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {c.rotulo}
                    {c.obrigatorio && " *"}
                  </p>
                  <Select value={mapa[c.campo]} onValueChange={(v) => setMapa({ ...mapa, [c.campo]: v })}>
                    <SelectTrigger size="sm" className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="-1">— ignorar —</SelectItem>
                      {dados.headers.map((h, i) => (
                        <SelectItem key={i} value={String(i)}>
                          {h || `coluna ${i + 1}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-secondary/50">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-medium">Nome</th>
                    <th className="px-2 py-1.5 text-left font-medium">Telefone</th>
                    <th className="px-2 py-1.5 text-left font-medium">Bairro</th>
                    <th className="px-2 py-1.5 text-left font-medium">Origem</th>
                  </tr>
                </thead>
                <tbody>
                  {previa.linhas.slice(0, 5).map((l, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-2 py-1.5">{l.nome}</td>
                      <td className="px-2 py-1.5">{l.telefone ?? "—"}</td>
                      <td className="px-2 py-1.5">{l.bairro ?? "—"}</td>
                      <td className="px-2 py-1.5">{l.origem ?? "porta"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-muted-foreground">
              {previa.linhas.length} linha(s) válidas
              {previa.semNome > 0 && ` · ${previa.semNome} sem nome (ignoradas)`}
              {previa.duplicados > 0 && ` · ${previa.duplicados} duplicada(s) serão puladas`}
            </p>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEtapa("entrada")}>
                <ArrowLeft className="size-4" /> Voltar
              </Button>
              <Button className="flex-1" disabled={mapa.nome === "-1" || previa.linhas.length === 0} onClick={importar}>
                Importar {previa.linhas.length - previa.duplicados} lead(s)
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
