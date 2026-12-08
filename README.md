# VetSys — Sistema Integrado de Gestão para Clínicas Veterinárias (MVP)

**Organização Fictícia:** TechVet Solutions  
**Disciplina:** Gestão de Projetos de Software (UFC — Campus de Crateús)  
**Discente:** Welington Paulo de Sousa (Matrícula: 552546)  
**Quadro GitHub Projects:** https://github.com/users/WelingtonSousaa/projects/16  

---

## Visão Geral e Arquitetura

O **VetSys** é uma plataforma web responsiva (modelo **SaaS — Mobile First**) planejada nos Incrementos 1, 2 e 3 sob um **Ciclo de Vida Híbrido (Preditivo + Ágil / Scrumban)** e implementada como MVP funcional para validação real dos requisitos, métricas **ISO/IEC 25010**, ciclo **PDCA** e controle integrado de mudanças (**CR-01**).

- **Back-end:** Python (`Flask 3.1+`, `Flask-CORS`) + Banco de Dados Relacional **SQLite** (com `PRAGMA foreign_keys = ON`, migrations automáticas, seeds realistas e transações atômicas ACID).
- **Front-end:** **React + Vite + Tailwind CSS v4** (Mobile First, acessível em desktop, tablet e smartphone).
- **Qualidade e Testes (PDCA / DoD):** Suíte automatizada `pytest` validando todas as regras críticas de negócio, segurança/LGPD, choque de horários (`HTTP 409`), fallback de mensageria (`Risco R2`) e rollback atômico (`CR-01 / Risco R3`).

---

## Rastreabilidade com EAP, Issues e Marcos

| Issue | Artefato / Módulo | Rastreabilidade PMBOK / Ágil / ISO |
| :--- | :--- | :--- |
| **#51** | `[Catch-Up]` Fundação técnica dos Incrementos 1 e 2 | PDM A/B/C, EAP 1.1–1.2, RNF01 (`/health`), RNF02, PDCA |
| **#52** | `[Epic]` MVP VetSys SaaS | EAP 1.0 (Fronteiras: sem hardware nem app nativo) |
| **#53** | `[US01]` Cadastro de Tutores e Pacientes (Pets 1:N) | RF01, ISO 25010 Segurança / LGPD (consentimento + CPF mascarado) |
| **#54** | `[US02]` Agenda Inteligente (Diária/Semanal/Mensal) | RF02, WBS Dictionary 1.3, bloqueio `409 Conflict`, meta `< 45s` |
| **#55** | `[US03]` Prontuário Eletrônico do Paciente (PEP) | US02, EAP 1.4, formulário enxuto (Mitigação R1 Ishikawa), anexos |
| **#56** | `[US04]` Gestão de Estoque e Alertas de Validade | EAP 1.5, Business Case (`~0%` desperdício de medicamentos) |
| **#57** | `[US05]` Motor de Lembretes 7d/1d (WhatsApp + Fallback) | RF03, Caminho Crítico (CPM), Adapter + Fallback E-mail (R2), PDCA |
| **#58** | `[Task]` Dashboard de KPIs + Onboarding Assistido | Marco 3 Item 5, ISO 25010 (`99,9%` SLA, `≥ 95%` onboarding), EVM |
| **#59** | `[Change Request]` CR-01 Importação CSV + Transição Híbrida | Marco 3 Item 6, preview linha a linha + rollback atômico (R1 + R3) |
| **#60** | `[QA & DevOps]` Testes Automatizados, LGPD e Deploy | CPM (Testes Finais e Deploy), EAP 1.6 e 1.7 |
| **#61** | `[Scrum & Kanban]` Board Ágil, WIP e Cerimônias | Seção 4 e Marco 3 Item 7 (`docs/scrum-kanban-evidencias.md`) |

---

## Como Executar o Sistema Localmente

### Pré-requisitos
- **Python 3.11+** (validado em Python 3.15.2)
- **Node.js 20+** e `npm`

### 1. Instalar dependências e gerar build do Front-end (Tailwind)
```powershell
# Back-end Python
python -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Front-end React + Tailwind CSS
npm --prefix frontend install
npm --prefix frontend run build
```

### 2. Subir o VetSys Completo (API Python + Banco SQLite + Front-end Tailwind)
```powershell
.\backend\.venv\Scripts\python.exe backend\run.py
```
Acesse no navegador: **http://127.0.0.1:8000**  
Endpoint de monitoramento (RNF01): **http://127.0.0.1:8000/health**

> *Modo desenvolvimento (Hot Reload):* Em um segundo terminal, execute `npm --prefix frontend run dev` e acesse `http://localhost:5173`.

### 3. Executar a Suíte de Testes Automatizados (PDCA / Definition of Done)
```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
