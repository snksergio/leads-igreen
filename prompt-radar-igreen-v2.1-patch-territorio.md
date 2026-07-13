# Patch v2.1 — Módulo Território
## Substitui a seção 5.4 (Mapa da região) do prompt v2 · Para execução no Claude Code

**Motivação:** o mapa v2 entregou pins e camadas — responde "onde estão as coisas", mas não responde "e daí". Este patch transforma a tela num workspace territorial que entrega **informação e apoio à decisão**, não só dado. Referências de padrão: painel de filtros lateral com categorias (marketplaces de mídia OOH), analítico acoplado ao mapa (fleet management), polígonos de área com estado (mapas de incidente), sincronização mapa ↔ lista (buscadores geográficos).
**Regra mantida:** sem direção visual — estrutura e comportamento aqui; cor, tipo e componentes vêm do design system.
**Data:** 13/07/2026

---

## 1. Conceito: três lentes táticas

O mapa serve táticas diferentes do licenciado. Cada lente muda os polígonos, os filtros relevantes e o painel analítico — sobre a mesma base de dados, sem recarregar.

| Lente | Pergunta que responde | O que o mapa mostra |
|---|---|---|
| **Operação** (default) | "Onde trabalho hoje?" | Pins dos meus leads por status, rede 30 dias, zona quente, rota |
| **Domínio** | "Quem manda onde? Onde não perder tempo, onde defender?" | Polígonos de bairro por estado competitivo |
| **Oportunidade** | "Onde ninguém chegou?" | Polígonos por score de oportunidade (whitespace) |

Seletor de lente segmentado no topo, ao lado do toggle Ilustração ↔ Mapa real (mantido da v2 — as lentes funcionam nos dois modos).

## 2. Layout da tela

- **Topo:** título + lente (segmented) + toggle Ilustração/Real.
- **KPI strip** (4 cards compactos) reagindo ao recorte filtrado em tempo real: leads ativos · retornos hoje · % de negativas com marca identificada · bairros com sinal.
- **Corpo em duas colunas:** mapa (~65%) + **painel lateral direito** (~35%, colapsável) com seções empilhadas:
  1. Busca de bairro/endereço.
  2. **Filtros** (seção 4).
  3. **Painel do bairro** (aparece ao clicar num polígono — seção 5).
  4. **Leads no recorte** — lista compacta sincronizada: reflete filtros + viewport; hover no item acende o pin (e vice-versa); clique abre o Detalhe do lead (painel já existente na v2).

## 3. Polígonos de bairro (choropleth)

- GeoJSON **aproximado e desenhado à mão** dos bairros seed (Santa Mônica, Tibery, Planalto, Umuarama, Brasil, Saraiva + 2 vizinhos) em `src/data/bairros.geo.ts`. Não usar shapefile oficial na POC — polígonos plausíveis bastam.
- Estados na lente **Domínio**: `dominio_igreen` · `disputa` · `dominio_concorrente` (carrega a marca líder) · `pouco_dado`. Preenchimento com opacidade baixa (o mapa continua legível), borda reforçada no hover, **legenda sempre visível**.
- Lente **Oportunidade**: gradiente de uma cor só por score (mock: potencial de UCs × baixa cobertura de registros), com os 2 bairros de maior score destacados.
- Lente **Operação**: polígonos quase neutros (só contorno); protagonismo dos pins, clusters e zona quente da v2.
- No modo Ilustração, os mesmos estados pintam as formas estilizadas — a lente é a mesma, muda só a base cartográfica.

## 4. Filtros (painel lateral)

- Comuns a todas as lentes: bairro (multi) · período (30d / 90d / tudo) · status.
- Lente Domínio: **concorrente (multi-chips, cada marca com cor própria consistente no sistema inteiro)** · tipo de sinal (negativa com marca · win-back · fechado iGreen).
- Lente Operação: urgência da próxima ação · motivo · origem.
- Contagem de resultados ao vivo ("23 leads no recorte") + limpar tudo. Filtros persistem ao trocar de lente quando fizerem sentido; os que não se aplicam ficam ocultos, não desabilitados.

## 5. Painel do bairro (clique no polígono)

- Cabeçalho: nome + resumo da lente (ex.: "Disputa — Bulbe 38% × iGreen 31% dos sinais").
- **Composição de sinais:** barra empilhada por marca (registros de campo) + clientes iGreen (base interna). 
- **Atividade:** mini série de 8 semanas (barras/sparkline) de abordagens no bairro.
- **Selo de fonte e volume, sempre:** `campo · 31 registros` / `interno · 12 clientes` / `ANEEL · contexto da distribuidora`. Abaixo de um piso (ex.: 8 registros), o bairro exibe estado `pouco dado` e **nenhuma leitura de domínio é afirmada**.
- Ações: **Filtrar leads deste bairro** · **Traçar rota** (Google directions em nova aba) · **Registrar por aqui** (abre Registro rápido com bairro pré-selecionado).
- Nota fixa: "Concorrência inferida de registros de campo agregados. Nunca identifica clientes."

## 6. Sugestão do Radar (mantida, agora acionável)

A faixa de sugestão da v2 ganha ação: "Tibery: alta taxa de retorno agendado" → botão **Aplicar** que ativa a lente Operação com o bairro filtrado e centraliza o mapa. Sugestão vem do mock de IA (`src/ai/`), coerente com os agregados do seed.

## 7. Dados seed adicionais

`src/data/bairros.geo.ts` — por bairro: polígono + agregados mock **coerentes com os 48 leads existentes**:
```ts
interface BairroAgg {
  id: string; nome: string; poligono: GeoJSON.Polygon;
  registrosCampo: Partial<Record<Concorrente, number>>;
  clientesIgreen: number;          // fonte: interno (mock)
  ucsProxy: number;                // fonte: ANEEL (contexto, mock)
  atividade8Semanas: number[];     // 8 inteiros
  estadoDominio: 'dominio_igreen' | 'disputa' | 'dominio_concorrente' | 'pouco_dado';
  marcaLider?: Concorrente;
  scoreOportunidade: number;       // 0–100
}
```
Distribuição pedida (conta a história na demo): Planalto = domínio iGreen · Tibery = domínio Cemig Sim · Santa Mônica = disputa (Bulbe × iGreen) · Umuarama = pouco dado · Saraiva e Brasil = alto score de oportunidade.

## 8. Critérios de sucesso do patch (demo ~90s)

1. Lente **Domínio** → o mapa conta a história sem nenhum clique (legenda + polígonos). Clicar em Tibery → painel mostra Cemig Sim líder **com selo de fonte e volume** → decisão demonstrável: "não gastar a manhã aqui".
2. Filtrar concorrente **Bulbe** → KPI strip, polígonos e lista reagem juntos.
3. Lente **Oportunidade** → Saraiva destaca → "Filtrar leads deste bairro" → lista sincroniza → hover acende pin.
4. Lente **Operação** → zona quente + rota do dia (fluxo v2 preservado).
5. Bairro com pouco dado **não afirma domínio** — mostra o estado e convida a registrar por lá.

## 9. Fora do escopo do patch

Roteirização automática multi-parada; shapefile oficial (IBGE); export/print de relatório; comparação entre bairros lado a lado (candidatos à v3 — visão gestor).

## 10. Notas técnicas

Manter Leaflet + adapter Google Maps da v2; polígonos via camada GeoJSON; hover/seleção e sincronização mapa↔lista via estado global (Zustand); cores de estado e de marca derivadas de tokens do DS (nenhum hex hardcoded); transições de lente sem remontar o mapa (troca de camadas, não de instância).
