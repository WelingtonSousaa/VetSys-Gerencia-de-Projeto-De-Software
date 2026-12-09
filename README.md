# VetSys — Sistema Integrado de Gestão para Clínicas Veterinárias

> **Plataforma SaaS Web (*Mobile First*) para gestão clínica, recepção inteligente, prontuário eletrônico (PEP), farmácia/estoque FEFO, automação de lembretes e migração assistida de dados.**

[![Backend](https://img.shields.io/badge/Backend-Python%20%7C%20Flask%20%7C%20SQLite-0F4C5C)](#arquitetura-e-stack-tecnológica)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%7C%20Tailwind%20CSS%20v4-C86D3B)](#arquitetura-e-stack-tecnológica)
[![Tests](https://img.shields.io/badge/Tests-pytest%209%2F9%20passing-2D6A4F)](#qualidade-testes-e-pdca)
[![Docker](https://img.shields.io/badge/Container-Docker%20Multi--Stage-0F4C5C)](#executando-com-docker-recomendado)
[![Status](https://img.shields.io/badge/Status-MVP%20Conclu%C3%ADdo%20%7C%20Pronto%20para%20Release%202-2D6A4F)](#próximos-passos-retomada-do-projeto--release-2)

**Organização Fictícia:** TechVet Solutions  
**Disciplina:** Gestão de Projetos de Software — Universidade Federal do Ceará (Campus de Crateús)  
**Responsável:** Welington Paulo de Sousa (Matrícula: `552546`)  
**Quadro GitHub Projects:** https://github.com/users/WelingtonSousaa/projects/16

---

## Sobre o Projeto

Clínicas veterinárias de pequeno e médio porte perdem até **15% do faturamento mensal potencial** com prontuários em papel, choques/ociosidade na agenda, esquecimento de reforços vacinais e medicamentos vencidos no estoque.

O **VetSys** nasceu como projeto integrador conduzido sob **Ciclo de Vida Híbrido (PMBOK + Scrumban)** ao longo de três marcos incrementais — da viabilidade financeira (`VPL R$ 46.119,45`, `TIR 42% a.a.`, `Payback 1 ano e 7 meses`, `BAC R$ 65.000,00`) até a engenharia completa de software e a **implementação de um MVP real, executável, testado e conteinerizado**.

---

## Implementação do MVP (Release 1 — Entregue)

Além do planejamento gerencial, foi construída uma **versão funcional ponta a ponta do VetSys**, consolidando na prática tanto as entregas técnicas pendentes dos Incrementos 1 e 2 (`#51`) quanto os módulos operacionais, controles de qualidade e a Change Request (`CR-01`) do Incremento 3 (`#52` a `#61`):

### Fluxo Clínico Integrado de Ponta a Ponta
- **Início (Resumo Operacional):** Exibe os atendimentos do dia com ação direta **"Atender"**, alertas imediatos da farmácia, fila de lembretes, checklist de **Primeiros Passos da Equipe** (mitigação do Risco Crítico **R1** — baixa adoção/tecnofobia) e painel gerencial recolhível com métricas ISO/IEC 25010 e referência EVM.
- **Busca Global Instantânea:** Disponível na barra superior em qualquer tela — permite localizar qualquer tutor ou pet e saltar em 1 clique para o **Prontuário** ou para o modal de **Novo Agendamento**.
- **Clientes e Pets (`RF01 / US01`):** Cadastro 1:N (um tutor vinculado a múltiplos pets), edição completa, proteção LGPD com **CPF mascarado** (`***.XXX.XXX-**`) e controle de consentimento para comunicações.
- **Agenda Inteligente (`RF02 / US02`):** Visões **Diária**, **Semanal com Drag-and-Drop** e **Mensal**, marcação por cores (*Consulta*, *Cirurgia*, *Retorno*), **bloqueio automático de sobreposição de horários (`HTTP 409 Conflict`)** para o mesmo veterinário e cronometragem implícita validando a meta ISO 25010 de **< 45 segundos** por agendamento.
- **Prontuário Eletrônico do Paciente — PEP (`US03`):** Integrado diretamente à Agenda (ao clicar em *Atender* e salvar o registro, a consulta é concluída automaticamente), com **formulário clínico enxuto** (apenas *Queixa* e *Conduta* obrigatórios — mitigando R1), alerta visual de alergias, registro de vacinas, referência a ficha física legada (**Modo Transição Híbrida CR-01**), **resumo imprimível para o tutor** e upload validado de exames (`PNG/JPG/WEBP/PDF` com preview).
- **Farmácia e Estoque FEFO (`US04`):** Ordenação automática pela validade mais próxima (*First Expired, First Out*), badges de alerta (`Vencido`, `Vence em breve ≤ 30d`, `Estoque baixo`), movimentações `+1 / -1` bloqueando saldo negativo e modal de **Histórico de Movimentações**.
- **Motor de Lembretes 7d/1d com Contingência (`RF03 / US05`):** Identifica vacinas e consultas nas janelas de **7 dias** e **1 dia**, bloqueia automaticamente tutores sem autorização LGPD (`BLOQUEADO_LGPD`), evita envios duplicados via **idempotência** e aplica o **Padrão Adapter** com **fallback automático para E-mail (`FALLBACK_EMAIL`)** em caso de queda da API do WhatsApp (mitigando **Risco R2**).
- **Importação Assistida de Planilhas (`CR-01`):** Fluxo seguro em duas etapas (*1. Conferir prévia linha a linha sem gravar* → *2. Confirmar importação atômica*) com **rollback completo** caso haja qualquer erro de validação (mitigando **Risco R3** e eliminando a transição *Big Bang*).

### Identidade Visual Autoral
A interface foi desenhada sob medida para o uso contínuo em clínicas (*Mobile First* — `RNF02`), utilizando fundo papel quente (`#F7F5F0`), sidebar clara (`#FAF8F4`), **Azul Petróleo (`#0F4C5C`)**, **Terracota (`#C86D3B`)** e **Verde Sálvia (`#2D6A4F`)**, com modais sob demanda e toasts discretos.

---

## Arquitetura e Stack Tecnológica

| Camada | MVP Atual (Release 1) | Arquitetura Alvo (Releases 2–4) |
| :--- | :--- | :--- |
| **Back-end** | Python (`Flask 3.1+`, `Flask-CORS`, `Gunicorn`) em camadas (`routes → services → db`) | Python + Workers assíncronos (`Celery/Dramatiq`) + Auth JWT/RBAC |
| **Front-end** | React 19 + Vite 6 + **Tailwind CSS v4** (*Mobile First*, bundle servido pela própria API) | SPA servida via CDN / Reverse Proxy TLS 1.3 |
| **Banco de Dados** | **SQLite 3** (`PRAGMA foreign_keys = ON`, migrations automáticas e seed realista) | **PostgreSQL 16+** (36 tabelas, *Row-Level Security* por `clinica_id` e `Exclusion Constraints`) |
| **Arquivos & Filas** | Diretório `backend/uploads/` com validação de extensão/tamanho | Object Storage (`S3 / R2 / GCS`) + `Redis` |
| **Empacotamento** | **Docker Multi-Stage** (`node:22-alpine` + `python:3.12-slim`) + `docker-compose.yml` | Deploy Cloud (AWS / GCP) com SLA `99,9%` e backups PITR |

---

## Documentação Completa de Engenharia (`docs/`)

Todo o projeto foi documentado em nível de sistema pronto para produção e continuidade de equipe:

| Artefato | Descrição | Arquivo |
| :--- | :--- | :--- |
| **Especificação de Requisitos (SRS)** | 42 RFs, 15 RNs, 24 RNFs (ISO 25010:2023), RBAC, BDD e Matriz de Rastreabilidade | [SRS-VetSys-Especificacao-de-Requisitos.md](docs/requirements/SRS-VetSys-Especificacao-de-Requisitos.md) |
| **Arquitetura C4 & Fluxos** | Diagramas C4 (Contexto, Contêineres, Componentes), Sequência (409, R2, CR-01) e Estados | [ARCHITECTURE-VetSys-C4-e-Fluxos.md](docs/architecture/ARCHITECTURE-VetSys-C4-e-Fluxos.md) |
| **Decisões Arquiteturais (ADRs)** | 7 ADRs formais justificando stack, banco, Adapter R2, RLS/LGPD e CR-01 | [ADRs-VetSys-Decisoes-Arquiteturais.md](docs/architecture/ADRs-VetSys-Decisoes-Arquiteturais.md) |
| **Contrato de API (OpenAPI 3.0)** | Especificação REST completa (MVP + rotas planejadas R2–R4) | [openapi.yaml](docs/api/openapi.yaml) |
| **Modelo ER Completo (36 Tabelas)** | Código DBML multi-tenant (8 TableGroups) + diagrama exportado em PDF | [vetsys-er-completo.dbml](docs/er-model/vetsys-er-completo.dbml) · [PDF](docs/er-model/vetsys-er-completo.pdf) |
| **Arquitetura de Banco de Dados** | Estratégia SQLite → PostgreSQL 16+, RLS, `btree_gist`, particionamento e DR | [DATABASE-VetSys-Arquitetura-e-Dicionario.md](docs/database/DATABASE-VetSys-Arquitetura-e-Dicionario.md) |
| **Design System & UX** | Paleta editorial clínica Tailwind, responsividade, hábitos de uso e WCAG 2.1 AA | [DESIGN-VetSys-Sistema-de-Design-e-UX.md](docs/design/DESIGN-VetSys-Sistema-de-Design-e-UX.md) |
| **Plano e Guia de Testes (QA)** | Estratégia PDCA/DoD, 24 casos de teste (`CT-01` a `CT-24`) e roteiro manual | [QA-VetSys-Plano-e-Guia-de-Testes.md](docs/tests/QA-VetSys-Plano-e-Guia-de-Testes.md) |
| **Knowledge Transfer (KT)** | Guia de onboarding técnico, convenções de Git e runbook (mitiga saída de dev) | [KT-VetSys-Guia-de-Transferencia-de-Conhecimento.md](docs/kt/KT-VetSys-Guia-de-Transferencia-de-Conhecimento.md) |
| **Evidências Scrum & Kanban** | Board ágil, limites de WIP (`3` / `2`), Sprints 1–2, Lead/Cycle Time e Retrospectiva | [scrum-kanban-evidencias.md](docs/scrum-kanban-evidencias.md) |

---

## Como Executar

### Executando com Docker (Recomendado)
Com o Docker Desktop ativo, um único comando compila o front-end Tailwind e sobe o back-end Python com **Gunicorn**, usuário não-root, `HEALTHCHECK` nativo e volumes persistentes:

```powershell
docker compose up --build -d
```
- **Aplicação Web & API:** http://127.0.0.1:8000
- **Healthcheck (`SLA 99,9%`):** http://127.0.0.1:8000/health
- **Subir também com PostgreSQL 16 (Release 2):** `docker compose --profile prod-db up --build -d`
- **Encerrar:** `docker compose down`

### Executando Localmente (Python + Node)
```powershell
# 1. Back-end Python
py -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# 2. Front-end React + Tailwind CSS
npm --prefix frontend install
npm --prefix frontend run build

# 3. Iniciar servidor integrado em http://127.0.0.1:8000
.\backend\.venv\Scripts\python.exe backend\run.py
```

---

## Qualidade, Testes e PDCA

A suíte automatizada (`pytest`) está integrada à **Definition of Done (DoD)** e valida todos os fluxos críticos em bancos SQLite isolados:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
- **9/9 testes automatizados passando** (saúde `/health`, Tutores/Pets 1:N + LGPD, choque de horário `HTTP 409`, PEP enxuto + bloqueio de upload `.exe`, alertas FEFO e bloqueio de saldo negativo, lembretes 7d/1d com fallback R2 + idempotência, KPIs/Onboarding, rollback atômico da CR-01 e fluxo integrado Agenda → PEP → Estoque).
- **Build de produção Tailwind/Vite:** `0` erros e `0` vulnerabilidades (`npm audit`).

---

## Próximos Passos (Retomada do Projeto — Release 2)

A **Release 1 (MVP)** e toda a documentação de arquitetura e requisitos foram concluídas. O projeto permanece estruturado e pronto para retomada na **Release 2** (registrada na issue única aberta no repositório), contemplando:

1. Migração do banco local (SQLite) para **PostgreSQL 16+** (`SQLAlchemy` + `Alembic`) com **Row-Level Security (`clinica_id`)** e **Exclusion Constraints (`btree_gist`)**.
2. Autenticação JWT/MFA, matriz completa de permissões **RBAC** e trilha imutável `auditoria_logs` (LGPD).
3. Conexão com provedores reais em produção (**WhatsApp Business API**, **SendGrid/SES**, **S3/R2** e filas **Redis**).
4. Evolução para **Fila de Espera**, **Pesquisas NPS (BSC)**, **Financeiro da Clínica (R3)** e **Internação (R4)**.
