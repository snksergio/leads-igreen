# Prompt — Protótipo Radar iGreen v2 · Visão do licenciado
## Para execução no Claude Code

**Uso:** contexto completo para gerar o protótipo web em código real. Este documento define necessidades, contexto e contratos de dados — deliberadamente **sem direção visual**: o design system governa cor, tipografia, espaçamento e componentes.
**Substitui:** prompt v1 (Claude Design). Mudanças: lista → **tabela + kanban** com toggle de visões; mapa → **dois modos** (ilustração + mapa real); IA simulada seguindo padrões de mercado (Pipedrive, Attio, Pipefy, Agendor).
**Data:** 13/07/2026

---

## 1. Contexto do produto

A iGreen vende energia por assinatura (geração distribuída compartilhada, mercado regulado): o cliente permanece na distribuidora local (ex.: CEMIG) e recebe créditos que geram desconto na conta. Quem vende é o **licenciado** — autônomo, majoritariamente sem formação formal em vendas, que hoje gerencia leads em planilha, caderno e WhatsApp. Retornos se perdem, portas já abordadas por colegas são batidas de novo, e o "não" (com motivo e concorrente) morre sem virar dado.

O Radar dá ao licenciado um gerenciador de leads que resolve essas dores — e, como subproduto do uso, cada registro alimenta a inteligência territorial da empresa. Este protótipo mostra **apenas a visão do licenciado**.

## 2. Persona e os dois momentos

Marcos, 34, licenciado há 8 meses em Uberlândia/MG. O produto serve dois momentos distintos da rotina dele:

1. **Calçada** — recém-saído de uma abordagem, 30 segundos, sol na tela. Precisa registrar o resultado em toques, sem digitar. Atendido pelo **Registro rápido** (modal acessível de qualquer tela).
2. **Mesa** — em casa ou na base, planejando o dia/semana. Precisa filtrar, ordenar, priorizar e enxergar a carteira. Atendido por **Tabela, Kanban, Fila e Mapa**.

O protótipo é web desktop-first (momento mesa é o foco desta versão), com o Registro rápido dimensionado para funcionar em viewport estreita.

## 3. Princípios de produto (não-negociáveis)

1. Registro completo em **menos de 30 segundos**; nenhum campo de texto obrigatório; voz opcional.
2. **Negativa nunca pune:** registrar um "não" conta como atividade e aparece como progresso.
3. **Todo lead ativo tem próxima ação.** Lead sem próxima ação agendada é anomalia que a interface evidencia (padrão activity-based selling). Vencimento de contrato de concorrente vira retorno win-back automaticamente.
4. **Anti-colisão é proteção, não vigilância:** aviso de "endereço já abordado pela rede", sem expor quem.
5. A ferramenta **chega cheia:** mapa e leitura de região mostram dado agregado (semente do time interno + dado público ANEEL) desde o primeiro uso.

## 4. Modelo de dados (mock, em memória + localStorage)

```ts
type StatusLead = 'novo' | 'em_conversa' | 'retorno' | 'fechado' | 'negativa';

type MotivoNegativa =
  | 'ja_tem_concorrente' | 'desconfianca' | 'conta_baixa'
  | 'imovel_alugado' | 'decide_com_outra_pessoa' | 'sem_interesse';
  // chips provisórios — serão validados em entrevistas

type Concorrente =
  | 'Energia Livre' | 'Comerc' | 'Energia de Todos' | 'Cemig Sim'
  | 'Bulbe' | 'Órigo' | 'Evolua' | 'Outra' | 'Não sei';
  // marcas reais da área CEMIG (dado ANEEL, Fase 1)

interface Lead {
  id: string;
  nome: string;              // apelido de rua: "Dona Cleuza", "Carlão da Oficina"
  bairro: string;
  endereco?: string;
  telefone?: string;
  lat: number; lng: number;  // coords reais dentro do bairro em Uberlândia
  status: StatusLead;
  origem: 'porta' | 'indicacao' | 'evento';
  motivoNegativa?: MotivoNegativa;
  concorrente?: Concorrente;
  vencimentoContrato?: string;   // 'YYYY-MM' — se presente + negativa → gera retorno win-back
  proximaAcao?: { tipo: 'visita' | 'ligacao' | 'whatsapp'; data: string; nota?: string };
  winBack: boolean;
  score: number;                 // 0–100, calculado (seção 7)
  criadoEm: string;
  eventos: Evento[];             // linha do tempo
}

interface Evento {
  id: string; data: string;
  tipo: 'abordagem' | 'retorno_cumprido' | 'mudanca_status' | 'nota' | 'voz';
  resultado?: 'fechou' | 'pediu_retorno' | 'negativa';
  detalhe?: string;
}
```

**Regras de transição** (aplicadas no kanban, na tabela e no registro rápido):
- → `negativa` exige `motivoNegativa`; se motivo = `ja_tem_concorrente`, exige `concorrente` e oferece `vencimentoContrato` opcional.
- `negativa` com `vencimentoContrato` → cria automaticamente `proximaAcao` ~60 dias antes do vencimento e marca `winBack: true`, movendo para `retorno`.
- → `retorno` exige `proximaAcao.data`.
- → `fechado` pede confirmação simples.
- Lead em `novo`/`em_conversa`/`retorno` sem `proximaAcao` futura = **"esfriando"** (badge após 7 dias sem evento; equivalente ao deal rotting).

## 5. Telas e necessidades

### 5.1 Meus leads — Tabela (visão padrão) + Kanban (toggle)

Toggle Tabela ↔ Kanban no topo, **sobre a mesma base de dados, sem recarregar** (padrão "pipelines as views"). Views salvas como atalhos de filtro: **Todos · Hoje · Win-back · Esfriando · Fechados**.

**Tabela** (TanStack Table):
- Colunas: nome (com avatar de iniciais), bairro, status (badge), contexto (motivo + concorrente quando houver), próxima ação (com cor de urgência), última atividade (relativa: "há 3 dias"), score (indicador compacto).
- Filtros combináveis: status, bairro, motivo, concorrente, urgência, esfriando. Busca global. Ordenação por qualquer coluna (default: score desc).
- Seleção múltipla com ações em lote: agendar retorno, marcar sem interesse, excluir (bulk actions vivem na tabela, não no kanban — padrão Pipedrive).
- Edição inline leve: próxima ação e bairro editáveis na célula.
- Densidade compacta; linha clicável abre o Detalhe do lead (painel lateral).

**Kanban** (dnd-kit):
- Colunas por status: Novo · Em conversa · Retorno · Fechado · Negativa, com contador por coluna.
- Card: nome, bairro, contexto em uma linha, chip de próxima ação com cor de urgência, badge win-back/esfriando quando aplicável.
- **Drag-and-drop com formulário de fase** (padrão Pipefy): soltar o card numa coluna que exige dados abre mini-form contextual (ex.: soltar em Negativa → chips de motivo; em Retorno → date picker). Cancelar devolve o card.
- Cores de urgência da próxima ação em todo o sistema: **atrasada = vermelho · hoje = verde · próxima = amarelo · sem ação = cinza** (padrão Pipedrive).

### 5.2 Registro rápido (modal global, atalho de teclado e botão fixo)

Fluxo de toque único, mantido da v1:
1. Selecionar lead existente ou "novo na hora" (nome + bairro).
2. Resultado: **Fechou / Pediu retorno / Negativa**.
3. Se negativa → chips de motivo; se "já tem concorrente" → chips de marca; vencimento opcional (mês/ano ou "não sei").
4. Se retorno → data em chips rápidos (hoje à tarde · amanhã · esta semana · escolher).
5. Confirmação com micro-recompensa (atividade contou) e desfazer.

**Voz (IA simulada):** botão de microfone em qualquer passo. No protótipo: gravação fake de 2s → "transcrição" mock → campos preenchidos automaticamente (ex.: "ela tem Bulbe, vence em outubro do ano que vem" → motivo, concorrente e vencimento preenchidos, destacados para confirmação). Padrão de mercado: a ligação/nota gera o próprio registro estruturado.

Micro-guia acessível: **"onde ver na conta de luz"** — a seção de compensação da fatura identifica a marca do concorrente.

### 5.3 Fila de retornos

Mantida da v1: grupos Hoje / Esta semana / Próximos, contexto do último registro no card, badge win-back, ações registrar / remarcar / WhatsApp (simulado). Cores de urgência consistentes com tabela e kanban. Estado "dia limpo" positivo.

### 5.4 Mapa da região — dois modos

Toggle **Ilustração ↔ Mapa real** no topo da tela.

**Modo Ilustração** (leitura e apresentação): representação estilizada da região por bairros (SVG custom — Santa Mônica, Tibery, Planalto, Umuarama), com densidade de leads/atividade por área, zona quente destacada, e o painel "Leitura da região" (concorrência agregada com barras: Bulbe forte, Cemig Sim forte, Energia Livre média, Comerc baixa — derivada de ANEEL + registros; sempre com a nota "referência agregada, nunca identifica clientes").

**Modo Mapa real** (analítico e operacional): Leaflet + OpenStreetMap por padrão (zero API key), arquitetura em adapter para trocar por Google Maps JS quando `VITE_GOOGLE_MAPS_API_KEY` existir.
- Pins reais em Uberlândia com clustering; cor do pin = status do lead.
- Camadas ligáveis: Meus leads · Já abordado pela rede (30 dias, pontos anônimos) · Zona quente (heat sutil).
- Popup do pin: nome, contexto, próxima ação, botões registrar / WhatsApp / rota (abre Google Maps directions em nova aba — funciona sem key).
- Job principal: **planejar a rota do dia** (padrão Agendor: mapa como ferramenta de visita, não dataviz).

### 5.5 Detalhe do lead (painel lateral)

Abre a partir de tabela, kanban, fila ou mapa. Conteúdo: identificação leve, **resumo IA** (2 frases geradas — mock — sintetizando histórico e recomendação), linha do tempo de eventos, próxima ação editável, ações: registrar, remarcar, fechar, WhatsApp.

### 5.6 Novo lead

Modal simples: apelido/nome, bairro (select), endereço opcional com "usar minha localização" (mock), telefone opcional, origem em chips.

## 6. Estados obrigatórios

- **Primeiro uso** (`?firstUse=1` ou toggle dev): sem leads próprios, mas mapa e leitura da região **já populados** com dado agregado — comunica o "chega cheia". Convite claro pro primeiro registro.
- Populado (default, seed abaixo). Carregando (skeletons). Vazio de filtro ("nenhum lead com esses filtros"). Dia limpo na fila.

## 7. IA simulada (mock com latência fake de 400–900ms)

Interface pronta para plugar API real depois (funções isoladas em `src/ai/` retornando Promises):
1. **Voz → estrutura**: transcrição fake → extração de resultado/motivo/marca/vencimento.
2. **Score de prioridade** (0–100, determinístico se passando por trás da fachada de IA): retorno atrasado > retorno hoje > win-back vencendo < 90 dias > novo sem contato > demais; penaliza esfriando.
3. **Resumo do lead**: 2 frases a partir dos eventos.
4. **Sugestão de área**: "Santa Mônica: alta taxa de retorno agendado — priorize as visitas de hoje por aqui."

## 8. Stack e estrutura

- **React + TypeScript + Vite. Tailwind. shadcn/ui** — se o registry do iGreen DS estiver configurado no ambiente, usar os componentes do DS; caso contrário, shadcn padrão com tokens neutros. Nenhuma decisão estética ad-hoc neste documento.
- **TanStack Table v8** (tabela), **dnd-kit** (kanban), **Leaflet + react-leaflet** (mapa real; adapter p/ Google Maps), **Zustand** (estado) ou Context se preferir, **date-fns** (datas, locale pt-BR).
- Dados: seed em `src/data/leads.seed.ts`, persistência de sessão em localStorage, reset disponível num menu dev discreto (com toggles firstUse / reduceMotion).
- Sem backend, sem autenticação.

## 9. Seed (conteúdo realista)

- **48 leads** distribuídos: ~8 novo, ~10 em conversa, ~14 retorno (3 hoje, sendo 1 atrasado; 2 win-back), ~6 fechado, ~10 negativa (metade com concorrente e 3 com vencimento).
- Bairros de Uberlândia com coords plausíveis dentro de cada um (centro ~ -18.9186, -48.2772): Santa Mônica, Tibery, Planalto, Umuarama, Brasil, Saraiva.
- Nomes com apelido de rua: "Dona Cleuza", "Seu Antônio", "Carlão da Oficina", "Marcinho", "Dona Marli"…
- Concorrentes e motivos apenas dos enums da seção 4. Datas coerentes com julho/2026. ~15 pontos anônimos "já abordado pela rede" no mapa.

## 10. Fora do escopo

Visões de gestor/diretoria; login; integrações reais (WhatsApp/ligação abrem links `wa.me`/`tel:` apenas); notificações; LGPD/consentimentos (fase posterior); gamificação completa (só a micro-recompensa do registro).

## 11. Critérios de sucesso (história demonstrável em ~4 min)

1. Abrir na tabela → filtrar "Esfriando" → ordenar por score → ação em lote de agendar retorno.
2. Alternar pro kanban → arrastar um card para Negativa → mini-form de motivo/marca/vencimento → card ganha badge win-back e aparece na Fila.
3. Registro rápido por voz → campos preenchidos sozinhos → confirmar em 2 toques.
4. Mapa real → ligar camada da rede → abrir popup de um pin → traçar rota.
5. Alternar pro modo ilustração → leitura da região com concorrência agregada.
6. Toggle de primeiro uso → tela chega cheia mesmo sem leads próprios.
