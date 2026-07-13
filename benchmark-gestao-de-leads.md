# Benchmark — Gestão de leads no mercado × Radar iGreen
## Análise comparativa e oportunidades de melhoria (sem alteração de escopo)

**Data:** 13/07/2026
**Premissa de produto (inalterada):** o Radar é uma gestão de leads **simples, eficaz e com template pronto** — o licenciado não monta pipeline, não cria automação, não configura nada. O **mapa é o produto analítico final**: o lugar onde os registros viram leitura de território. Este benchmark serve para roubar o que o mercado faz de melhor em **visualização, usabilidade e agilidade** — e para listar explicitamente o que NÃO copiar.

---

## 1. Quem foi analisado (por cluster)

### A. CRMs de pipeline clássicos — Pipedrive, HubSpot (free), Zoho Bigin
- **Pipedrive** é a referência que o spec original já seguia (activity-based selling, cores de urgência, bulk actions na tabela). Em 2025–26 o foco deles virou IA aplicada: o *AI Sales Assistant* analisa a carteira e **recomenda a próxima melhor ação**, sinaliza negócios parados ("stalled/neglected") e resume padrões de ganho/perda — insights entregues como cards prontos, não como dashboards para montar.
- **HubSpot free**: o padrão de excelência em *onboarding guiado* — tooltips, checklist de primeiros passos, produtividade em horas. A crítica recorrente: excesso de abas e menus quando cresce. Confirma nossa tese de poucas telas.
- **Zoho Bigin**: o "anti-Zoho" — CRM **deliberadamente mínimo** com templates prontos por caso de uso, montado em minutos. É a validação comercial do nosso posicionamento "chega pronto".

### B. Nova geração data-first — Attio, folk
- **Attio**: UX tipo Notion, filtros instantâneos, **command palette / atalhos em tudo**, e o "Ask Attio" (perguntar à carteira em linguagem natural). A crítica das reviews: flexibilidade demais vira complexidade — custom objects não são para o nosso usuário.
- **folk**: setup em 15 minutos, UI de produto consumer. Fraquezas apontadas (sem mobile, sem relatórios) mostram que **simplicidade sem execução em campo não basta** — nosso diferencial é justamente o campo.

### C. Work management adaptado — Monday CRM, ClickUp, Notion
- Vendem **templates prontos "configure em minutos"** — a promessa é boa e o marketing é forte, mas a mecânica por baixo é um construtor de boards genérico. Aprendizado: comunicar "template pronto" como valor central (como eles fazem), sem herdar o construtor.

### D. Processos — Pipefy
- Já emprestamos o melhor deles: **formulário de fase** ao mover card (nosso kanban exige motivo/marca/data ao soltar). O resto (BPM, automações, SLA) está fora da tese.

### E. Messenger-first BR/LATAM — Kommo, DataCrazy
- **Kommo**: pipeline construído em volta da **conversa** (WhatsApp como fonte primária de lead), inbox unificado, salesbot. Para o licenciado, WhatsApp é O canal — mas chatbot/inbox omnichannel é peso de time de atendimento, não de vendedor de rua.
- **DataCrazy**: BI interno (conversão por origem, tempo por etapa), IA de intenção/sentimento, multiatendimento. Confirma a demanda BR por **métrica de conversão por origem** — que nós podemos entregar de forma muito mais simples (temos origem ⛺ feirão/porta/indicação nos dados).

### F. Vendas consultivas BR — Agendor, RD Station CRM
- **Agendor** (citado no spec como referência de mapa): app de campo com **registro na hora da visita, rota do dia, resumo diário de tarefas** — o retrato do nosso "Meu dia". Os updates de 2025 deles foram quase todos em tornar o app mobile auto-suficiente (cadastro completo na visita, sem depender do desktop).
- **RD Station CRM**: força na integração marketing→vendas e no ecossistema BR; padrão de "lead chega distribuído pro vendedor sem fricção".

### G. Porta-a-porta / canvassing (o cluster mais próximo do Radar) — SalesRabbit, Badger Maps, SPOTIO
- **SalesRabbit**: captura digital de lead na porta, territórios, **gamificação/leaderboards**, onboarding em dias, e **modo offline confiável** ("funciona no bairro sem sinal, sincroniza depois").
- **Badger Maps**: rota otimizada como produto inteiro — valida nossa "Rota do dia".
- Padrão UX do cluster: **"mobile-first que funciona com uma mão no estacionamento entre paradas"** e "registrar sem desacelerar" — exatamente o nosso Registro rápido de 30s.

---

## 2. Matriz: padrão de mercado × Radar hoje

| Padrão de mercado | Quem faz bem | Radar hoje |
|---|---|---|
| Views salvas como atalhos de filtro | Pipedrive, Attio | ✅ Temos (Todos/Hoje/Win-back/Esfriando/Fechados) |
| Kanban com formulário de fase | Pipefy | ✅ Temos |
| Cores de urgência consistentes | Pipedrive | ✅ Temos |
| Bulk actions na tabela | Pipedrive | ✅ Temos |
| Agenda de execução do dia | Agendor, SalesRabbit | ✅ Temos (Meu dia) |
| Rota do dia / mapa operacional | Badger, Agendor | ✅ Temos (Mapa v3) |
| Território analítico (cobertura, oportunidade) | SPOTIO, ninguém faz bem no BR | ✅ **Nosso diferencial** |
| Registro por voz → estrutura | Pipedrive (call summary) | ✅ Temos (mock) |
| Modal de atendimento com histórico/anexos | HubSpot, Kommo | ✅ Temos |
| Onboarding guiado com checklist | HubSpot, Bigin | ⚠️ Parcial (só empty states) |
| Relatório simples de conversão/perda | Pipedrive Insights, DataCrazy | ❌ Não temos |
| Próxima melhor ação por IA (cards prontos) | Pipedrive AI | ⚠️ Parcial (1 sugestão no mapa) |
| Command palette / atalhos globais | Attio | ⚠️ Parcial (só atalho R) |
| WhatsApp com mensagem pronta por contexto | Kommo | ⚠️ Parcial (link wa.me vazio) |
| Metas de atividade / gamificação leve | Pipedrive goals, SalesRabbit | ⚠️ Parcial (micro-recompensa) |
| Detecção de duplicado ao cadastrar | HubSpot, Attio | ❌ Não temos (halo é visual) |
| Offline-first / PWA | SalesRabbit | ❌ Não temos |
| Import com mapeamento de colunas | Todos | ❌ Botão mock |

---

## 3. Oportunidades priorizadas (fiéis à tese)

### P1 — alto impacto, baixo atrito conceitual

1. **Painel "Meus resultados"** (Pipedrive Insights + DataCrazy, radicalmente simplificado). Uma tela (ou aba no Meu dia) com 4 leituras fixas, sem configuração: funil do mês (abordagens → conversas → fechamentos), **conversão por origem** (feirão × porta × indicação — já temos o dado!), motivos de negativa (top 3), atividade semanal (barras). Fecha o ciclo "registro → leitura" que hoje só existe no mapa territorial; aqui é a leitura *pessoal*.
2. **WhatsApp com mensagem pronta por contexto** (Kommo, sem chatbot). Todo botão WhatsApp abre com texto pré-preenchido pelo contexto: retorno hoje → "Oi Dona Geralda, confirmando nossa conversa de hoje às 14h…"; win-back → mensagem de vencimento. 1 toque a menos, zero digitação na rua. (`wa.me/?text=` — trivial.)
3. **Metas e sequência de atividade** (Pipedrive activity goals + SalesRabbit, versão leve). No Meu dia: meta diária de registros (ex.: 10), anel de progresso e sequência de dias ativos ("3 dias seguidos"). Reforça o princípio "negativa também é progresso" com mecânica, não só texto.
4. **Alerta de duplicado no cadastro** (HubSpot dedupe + nosso anti-colisão). Ao criar lead a <30m de porta com histórico (lead próprio, rede ou cliente), avisar antes de salvar: "essa casa já tem histórico — abrir o registro existente?". O dado dos halos virando proteção ativa.
5. **Checklist de primeiro uso** (HubSpot/Bigin). 4 passos no primeiro acesso: registre 1 abordagem → veja o lead na tabela → abra o mapa → trace 1 rota. Barato e resolve o "e agora?" do dia 1.

### P2 — segunda onda

6. **Command palette (Ctrl+K)** (Attio): buscar lead, trocar de tela, registrar, filtrar — tudo do teclado; no protótipo já temos `cmdk` instalado (shadcn command).
7. **"3 ações de agora"** (Pipedrive next-best-action): a Sugestão do Radar vira um bloco de até 3 cards acionáveis no Meu dia (1 atrasado + 1 win-back vencendo + 1 esfriando), cada um com botão de executar.
8. **Import real com mapeamento** (todos): CSV → prévia → mapear colunas → validar duplicados. O botão mock já reservou o lugar.
9. **Filtro de período + comparação no mapa mercado** ("30d vs 90d"): cobertura crescendo/caindo por bairro — seta de tendência nos polígonos.

### P3 — horizonte (validar antes)

10. **"Pergunte ao Radar"** (Ask Attio): linguagem natural sobre a carteira ("quem devo visitar amanhã no Tibery?") — nosso mock de IA já tem a fachada pronta em `src/ai/`.
11. **PWA offline-first** (SalesRabbit): registro na rua sem sinal com sync posterior — decisão de engenharia para a fase real do produto, não do protótipo.
12. **Leaderboard da rede** (SalesRabbit): ranking de atividade entre licenciados — cuidado: pode violar o princípio "proteção, não vigilância"; se fizer, só opt-in e por atividade (nunca por resultado).

### O que conscientemente NÃO copiar

- **Construtor de automações/workflows** (Zoho, Monday, Pipefy, DataCrazy) — o Radar é template pronto; automação embutida e invisível (win-back automático já é isso).
- **Pipelines/objetos customizados** (Attio, Salesforce) — um funil só, com regras fixas.
- **Inbox omnichannel + chatbot** (Kommo, DataCrazy) — o licenciado conversa no WhatsApp dele; o Radar só encurta o caminho.
- **Dashboards configuráveis** (Salesforce, HubSpot pago) — leituras fixas e opinativas, nunca um builder.
- **Enriquecimento automático de dados** (Attio) — nosso lead é "Dona Cleuza da casa verde", não uma empresa com CNPJ público.

---

## 4. Fontes

- [Attio review — CRM.org](https://crm.org/news/attio-review) · [Attio 2026 review — Authencio](https://www.authencio.com/blog/attio-crm-review-features-pricing-customization-alternatives) · [Attio produtividade](https://attio.com/platform/productivity)
- [Pipedrive AI Sales Assistant](https://www.pipedrive.com/en/features/ai-sales-assistant) · [Pipedrive Sales Assistant KB](https://support.pipedrive.com/en/article/sales-assistant) · [Pipedrive review 2026 — ToolChase](https://toolchase.com/tool/pipedrive/)
- [Kommo WhatsApp CRM](https://www.kommo.com/whatsapp/) · [Kommo Salesbot](https://www.kommo.com/support/crm/salesbot-step-and-action-types/)
- [Agendor — retrospectiva 2025](https://www.agendor.com.br/blog/retrospectiva-agendor-2025/) · [Agendor + RD Station](https://www.rdstation.com/integracoes/agendor/) · [RD Station CRM novidades mai/2025](https://www.rdstation.com/blog/vendas/novidades-de-maio-rd-station-crm/)
- [DataCrazy](https://datacrazy.io/) · [Guia DataCrazy](https://mktcommarcos.com.br/blog/guia-completo-tudo-sobre-o-crm-datacrazy)
- [HubSpot CRM review 2026 — OnePageCRM](https://www.onepagecrm.com/crm-reviews/hubspot/) · [HubSpot CRM review — crm.org](https://crm.org/news/hubspot-crm-review)
- [Bigin templates](https://www.bigin.com/templates/) · [folk vs monday CRM](https://till-freitag.com/en/blog/folk-vs-monday-crm-en) · [monday CRM templates](https://monday.com/crm/templates)
- [SalesRabbit door knocking](https://salesrabbit.com/free-door-knocking-app/) · [SalesRabbit vs Badger — Gralio](https://gralio.ai/compare/badger-maps-vs-salesrabbit) · [Best field sales apps — SPOTIO](https://spotio.com/blog/best-apps-for-sales-reps/) · [Canvassing platforms 2025 — Knockbase](https://www.knockbase.com/blog/top-canvassing-software-platforms-for-high-performance-field-teams)
