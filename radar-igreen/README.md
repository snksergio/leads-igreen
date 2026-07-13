# Radar iGreen · Protótipo v2 — visão do licenciado

Mini CRM de captura e gerenciamento de leads para o licenciado iGreen. Protótipo web desktop-first, sem backend — dados mock em memória com persistência em localStorage.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
```

- `?firstUse=1` na URL (ou menu ⋮ no topo) simula o primeiro uso.
- Menu ⋮ também tem **reset dos dados** e **reduzir animações**.
- Atalho **R** abre o Registro rápido de qualquer tela.

## Roteiro de demo (~4 min)

1. **Tabela** → view "Esfriando" → selecionar todos → **Agendar retorno** em lote.
2. Alternar para **Kanban** → arrastar um card para **Negativa** → mini-form de motivo/marca/vencimento → card ganha badge **win-back** e cai na Fila (regra: vencimento anotado → retorno automático ~60 dias antes).
3. **Registro rápido** → botão **Falar** → gravação simulada → campos preenchidos pela IA → confirmar em 2 toques.
4. **Mapa real** → ligar camada "Já abordado pela rede" → clicar num pin → **Rota** (abre Google Maps directions).
5. Alternar para **Ilustração** → leitura da região com concorrência agregada (ANEEL + rede).
6. Menu ⋮ → "Simular primeiro uso" → carteira vazia, mas mapa e leitura **já chegam cheios**.

## Módulo Território (patch v2.1) — demo ~90s

Mapa **full-screen com a UI sobreposta** e três lentes táticas sobre a mesma base:

1. Lente **Domínio** → o choropleth conta a história sem clique → clicar em **Tibery** → painel mostra Cemig Sim líder com selo de fonte e volume ("não gastar a manhã aqui").
2. Filtros → concorrente **Bulbe** → KPI strip, polígonos e lista reagem juntos.
3. Lente **Oportunidade** → **Saraiva** destaca (score 91) → "Filtrar bairro" → lista sincroniza com filtros + área visível → hover na lista acende o pin.
4. Lente **Operação** → zona quente, camadas e rota do dia (fluxo v2 preservado); **Sugestão do Radar** ganhou botão **Aplicar**.
5. Bairro com pouco dado (< 8 sinais) **não afirma domínio** — mostra o estado e convida a "Registrar por aqui" (bairro pré-selecionado no Registro rápido).

## Stack

React 19 + TypeScript + Vite · Tailwind v4 · shadcn/ui (tokens neutros) · TanStack Table v8 · dnd-kit · Leaflet + OpenStreetMap (adapter pronto p/ Google Maps via `VITE_GOOGLE_MAPS_API_KEY`) · Zustand · date-fns (pt-BR)

## Estrutura

```
src/
  ai/            IA simulada (voz→estrutura, score, resumo, sugestão de área) — Promises com latência fake
  data/          tipos + seed (48 leads em Uberlândia, 15 pontos anônimos da rede)
  lib/           regras de domínio: urgência, esfriando, contexto
  map/           adapter de provider de mapa
  store/         Zustand + localStorage + regras de transição (win-back automático etc.)
  views/         Tabela, Kanban, Fila, Mapa (ilustração SVG + Leaflet)
  components/    Registro rápido, Detalhe do lead, Novo lead, formulários reutilizáveis
```
