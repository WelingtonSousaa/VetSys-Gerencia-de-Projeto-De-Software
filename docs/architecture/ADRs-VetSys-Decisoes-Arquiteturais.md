# Architecture Decision Records (ADRs) — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `ADR-VETSYS-001` |
| **Versão** | `1.0 — Consolidação das Decisões Arquiteturais (R1–R4)` |
| **Data** | `08/12/2026` |
| **Responsável** | Welington Paulo de Sousa (GP / Arquiteto do Projeto) |

Este documento formaliza os **Architecture Decision Records (ADRs)** que justificam as decisões estruturais do **VetSys**, garantindo rastreabilidade histórica, alinhamento com o orçamento (`BAC R$ 65.000,00`), mitigação de riscos (`R1–R5`) e continuidade em caso de troca de membros da equipe.

---

## ADR-001: Ciclo de Vida Híbrido e Evolução Incremental em 4 Releases
- **Status:** Aceita
- **Contexto:** O projeto possui restrições firmes de orçamento (`CAPEX R$ 65k`), prazo (`6 meses / 12 Sprints`) e conformidade regulatória (LGPD), mas requisitos de interface e fluxo clínico sujeitos a ajustes contínuos com veterinários e recepcionistas.
- **Decisão:** Adotar **Ciclo de Vida Híbrido (PMBOK + Scrumban)** com entregas incrementais organizadas em **4 Releases (`R1 MVP → R2 Multi-Tenant/LGPD/Retenção → R3 Operação/Financeiro → R4 Escala SaaS/Internação`)**, mantendo as fronteiras contratuais/orçamentárias preditivas e a construção técnica iterativa.
- **Alternativas Avaliadas:** Cascata puro (alto risco de rejeição tardia pelo usuário final) ou Ágil sem governança de baseline (incompatível com aprovação executiva de VPL/TIR).
- **Consequências:** Permite colocar valor em produção rapidamente (MVP) sem refazer o núcleo de dados graças às chaves estrangeiras opcionais entre domínios.

---

## ADR-002: Back-end em Python (Flask Modular) com Arquitetura em Camadas
- **Status:** Aceita
- **Contexto:** A equipe de desenvolvimento (`2 Devs Full-Stack`) precisa de alta produtividade, legibilidade clara para manutenção e excelente ecossistema de testes (`pytest`), automação de dados (CSV/CR-01) e futuras integrações.
- **Decisão:** Construir a API REST em **Python 3 (`Flask 3.1+`)** estruturado rigidamente em camadas (`routes` → `services` → `db`), servindo também o bundle estático do front-end em modo integrado para simplificar a implantação inicial.
- **Alternativas Avaliadas:** Node.js/Express (bom, porém solicitado Python pelo sponsor técnico), Django monolítico (mais acoplado para o MVP enxuto), microsserviços (overengineering para equipe de 6 pessoas).
- **Consequências:** Código limpo, 100% compatível com Python 3.15+ sem compilação nativa pesada, testes `pytest` executando em ~1 segundo e caminho natural para Gunicorn + Workers Celery em produção.

---

## ADR-003: Front-end Web SPA Responsivo (*Mobile First*) em React + Tailwind CSS v4
- **Status:** Aceita
- **Contexto:** O escopo exclui explicitamente aplicativos móveis nativos (App Store / Play Store), mas exige operação fluida tanto na recepção (desktop) quanto dentro dos consultórios (tablets/smartphones — `RNF02`), com curva de aprendizado mínima (`Risco R1`).
- **Decisão:** Utilizar **React + Vite + Tailwind CSS v4** com design system semântico padronizado (cores por tipo de agenda, alertas visuais de estoque e formulários enxutos).
- **Alternativas Avaliadas:** Templates SSR puros (menor interatividade para drag-and-drop na agenda), app híbrido React Native/Flutter (fora da fronteira de escopo do Incremento 1).
- **Consequências:** Bundle leve (~6 kB CSS gzip), excelente tempo de carregamento em clínicas com internet instável (Ishikawa R1) e uma única base de código atendendo todos os dispositivos.

---

## ADR-004: Persistência em Duas Fases — SQLite (MVP) → PostgreSQL 16+ (Produção)
- **Status:** Aceita
- **Contexto:** O MVP precisa rodar localmente com zero fricção de instalação para validação rápida e demonstração acadêmica/piloto, enquanto o sistema SaaS multi-clínica exige alta concorrência, isolamento rigoroso e integridade relacional para 36 tabelas.
- **Decisão:** Usar **SQLite 3** (`PRAGMA foreign_keys = ON`) na Release 1 (MVP) e migrar para **PostgreSQL 16+ gerenciado** (com `SQLAlchemy + Alembic`, `Row-Level Security` e `Exclusion Constraints` via `btree_gist`) a partir da Release 2, complementado por **Object Storage (S3/R2)** para exames e **Redis** para filas assíncronas.
- **Alternativas Avaliadas:** MongoDB (inadequado para transações financeiras, estoque FEFO e forte modelo relacional), MySQL (inferior ao PostgreSQL em RLS, Exclusion Constraints e `JSONB`).
- **Consequências:** Zero atrito no MVP + escalabilidade enterprise comprovada sem custo de licença de banco proprietário.

---

## ADR-005: Padrão Adapter e Fallback Automático para Mensageria (Mitigação Risco R2)
- **Status:** Aceita
- **Contexto:** O envio de lembretes 7d/1d via WhatsApp (`RF03`) está no **Caminho Crítico (CPM)** e depende de API de terceiros sujeita a mudanças de contrato, bloqueios ou quedas (**Risco R2**).
- **Decisão:** Isolar provedores externos atrás de uma interface abstrata (`NotificationProvider`) com estratégia de **failover automático**: se `WhatsAppProvider` falhar, `EmailFallbackProvider` é acionado na mesma transação lógica e auditado como `FALLBACK_EMAIL`, combinado com `idempotency_key` única contra spam.
- **Alternativas Avaliadas:** Chamar a API do WhatsApp diretamente nos serviços de domínio (alto acoplamento e parada total dos alertas em caso de queda).
- **Consequências:** Continuidade operacional garantida mesmo com indisponibilidade do WhatsApp e 100% testável via simulação automatizada (`pytest`).

---

## ADR-006: Multi-Tenancy Lógico (`clinica_id` + RLS) e Privacidade *by Design* (LGPD)
- **Status:** Aceita
- **Contexto:** O VetSys é um SaaS que armazena dados pessoais de tutores e histórico médico veterinário sob a **LGPD** (**Risco R4** — punições legais e perda de reputação).
- **Decisão:** Adotar **banco compartilhado com isolamento lógico por `clinica_id` reforçado por PostgreSQL Row-Level Security (RLS)**, consentimento LGPD explícito/versionado bloqueando comunicações sem aceite, CPF cifrado em repouso (`AES-256`) + mascarado na UI e tabela imutável `auditoria_logs`.
- **Alternativas Avaliadas:** Um banco de dados físico por clínica (custo operacional inviável para clínicas de pequeno porte no modelo SaaS acessível).
- **Consequências:** Custo de infraestrutura enxuto (OPEX controlado), conformidade jurídica auditável e proteção em dupla camada (aplicação + banco).

---

## ADR-007: Migração Assistida CSV com Preview e Rollback Atômico (`CR-01 / R3`)
- **Status:** Aceita
- **Contexto:** Clínicas vindas do papel/planilhas resistem à virada abrupta (*Big Bang* — Ishikawa **R1**) e correm risco grave de corrupção ou perda de histórico clínico na carga inicial (**Risco R3 — Alta**).
- **Decisão:** Aprovar a **Change Request CR-01** com escopo controlado (R$ 2.400 internos, sem contratação extra): disponibilizar modelo CSV, etapa obrigatória de **preview linha a linha sem escrita** e **commit atômico *all-or-nothing*** (qualquer erro aborta com `ROLLBACK` total e auditoria em `importacoes_lotes`), além do campo `ficha_legada_ref` no PEP.
- **Alternativas Avaliadas:** Rejeitar CR-01 (alto risco de cancelamento SaaS por R1) ou permitir importação parcial ignorando erros (risco de históricos órfãos e perda silenciosa de dados — R3).
- **Consequências:** Protege o `VPL` de R$ 46.119,45 atacando simultaneamente o risco crítico R1 e o risco alto R3 com impacto mínimo no cronograma.
