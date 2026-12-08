# Evidências Ágeis — Scrum & Kanban (Issue #61 · Marco 3)

## 1. Coerência com a Abordagem Híbrida (Incremento 1)
Conforme definido no Incremento 1, o projeto **VetSys** adota um **Ciclo de Vida Híbrido**:
- **Camada Preditiva (PMBOK):** Business Case, Viabilidade Financeira (`VPL R$ 46.119,45`, `TIR 42%`, `Payback 1a7m`), Project Charter, orçamento-base (`BAC R$ 65.000,00`), contratos de aquisição e Controle Integrado de Mudanças (`CR-01`).
- **Camada Ágil (Scrumban — Scrum + Kanban):** Desenvolvimento iterativo-incremental dos módulos do software (`US01–US05`, `CR-01` e `KPIs`), priorização contínua do `Product Backlog` e entrega validada sob a `Definition of Done (DoD)` reforçada pelo ciclo **PDCA**.

---

## 2. Configuração do Board Kanban/Scrum no GitHub Projects
**URL do Board:** `https://github.com/users/WelingtonSousaa/projects/16`

| Coluna do Fluxo | Significado (Scrum/Kanban) | Limite de WIP | Justificativa (Equipe `n = 6`) |
| :--- | :--- | :---: | :--- |
| **Product Backlog** | Épicos, User Stories, Riscos e CRs priorizados | Sem limite | Repositório ordenado por valor de negócio × risco |
| **Sprint Backlog (Ready)** | Itens refinados com critérios de aceite e Story Points | 6 itens | Compromisso da Sprint pronta para puxar |
| **In Progress** | Itens em desenvolvimento ativo | **WIP: 3** | 2 Devs Full-Stack + 1 UX/UI (evita multitarefa excessiva) |
| **Review / Test** | Revisão técnica, validação ISO 25010 e testes `pytest` | **WIP: 2** | 1 QA + revisão cruzada (evita gargalo na qualidade) |
| **Done** | Critérios de aceite atendidos + testes automatizados 100% | Sem limite | Incremento potencialmente entregável (DoD cumprida) |

---

## 3. Planejamento e Execução das Sprints de Implementação MVP

### Sprint 1 — Fundação & Catch-Up (21 Story Points)
- **Sprint Goal:** Concluir todas as entregas técnicas atrasadas dos Incrementos 1 e 2 e disponibilizar o fluxo completo de recepção (Tutores/Pets + Agenda Inteligente).
- **Itens no Sprint Backlog:**
  - `#51` `[Catch-Up]` Setup, Banco Relacional SQLite, API Base Python, UI Base Tailwind e Base `pytest` (8 pts)
  - `#53` `[US01]` Cadastro de Tutores e Pets 1:N com LGPD (5 pts)
  - `#54` `[US02]` Agenda Inteligente por cores com bloqueio de choque `409` e meta `< 45s` (8 pts)
- **Sprint Review:** Validados endpoints `/health`, `/api/tutores`, `/api/pets` e `/api/agendamentos`; bloqueio de sobreposição confirmado via teste automatizado e drag-and-drop operacional.

### Sprint 2 — Módulos Core, CR-01, KPIs & Entrega Marco 3 (31 Story Points)
- **Sprint Goal:** Entregar PEP enxuto, Estoque com alertas, Motor de Lembretes com fallback R2, Importação CSV atômica (CR-01), Dashboard de KPIs/Onboarding e consolidação documental do Marco 3.
- **Itens no Sprint Backlog:**
  - `#55` `[US03]` PEP enxuto + anexos de exames (8 pts)
  - `#56` `[US04]` Estoque com alertas de validade/reposição (5 pts)
  - `#57` `[US05]` Motor de Lembretes 7d/1d + Adapter/Fallback E-mail R2 (8 pts)
  - `#58` `[Task]` Dashboard de KPIs, Healthcheck e Onboarding R1 (5 pts)
  - `#59` `[Change Request]` CR-01 Importação CSV com preview e rollback atômico R3 (5 pts)
  - `#60` `[QA & DevOps]` Suíte completa `pytest`, build Tailwind e documentação final
  - `#61` `[Scrum & Kanban]` Consolidação das cerimônias e métricas ágeis

---

## 4. Métricas Ágeis (Lead Time, Cycle Time e Definition of Done)
- **Lead Time:** Tempo total desde a criação da issue no `Product Backlog` até a coluna `Done`.
- **Cycle Time:** Tempo ativo desde a entrada em `In Progress` até `Done`, controlado pelos limites de WIP (`3` em desenvolvimento, `2` em revisão/testes) para reduzir fila e defeitos escapados.
- **Definition of Done (DoD — PDCA do Inc. 2):**
  1. Critérios de aceite da User Story 100% implementados (back-end Python + front-end Tailwind responsivo).
  2. Testes unitários e de integração (`pytest`) escritos e passando sem falhas.
  3. Build de produção do front-end (`vite build`) gerando 0 erros e 0 vulnerabilidades críticas.
  4. Rastreabilidade garantida via commit referenciando o número da issue no GitHub.

---

## 5. Sprint Retrospective (Lições Aprendidas)
- **O que funcionou bem:** A unificação do back-end Python (`Flask` + `SQLite` nativo) servindo o bundle compilado `Tailwind CSS` reduziu a complexidade operacional (execução em 1 comando) e garantiu 100% dos testes automatizados passando rapidamente. O padrão **Adapter** no motor de lembretes provou na prática a mitigação do risco **R2** (queda do WhatsApp → fallback e-mail).
- **Pontos de melhoria identificados:** Manter labels, milestones e descrições preenchidos desde o primeiro dia do projeto evita retrabalho de governança próximo às datas de corte.
- **Ação PDCA de Encerramento:** Incorporar a execução obrigatória de `pytest` + `npm run build` antes de qualquer release/entrega.
