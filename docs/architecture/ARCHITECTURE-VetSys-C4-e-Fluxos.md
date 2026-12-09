# Arquitetura de Software e Fluxos Comportamentais — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `ARCH-VETSYS-001` |
| **Versão** | `3.0 — Arquitetura MVP + Alvo de Produção Multi-Tenant (R1–R4)` |
| **Data** | `08/12/2026` |
| **Decisões Relacionadas** | `docs/architecture/ADRs-VetSys-Decisoes-Arquiteturais.md` |
| **Contrato de API** | `docs/api/openapi.yaml` |
| **Modelo de Dados** | `docs/er-model/vetsys-er-completo.dbml` · `docs/database/DATABASE-VetSys-Arquitetura-e-Dicionario.md` |

---

## 1. Visão Geral Arquitetural

A arquitetura do **VetSys** segue o estilo **Monólito Modular em Camadas (Python)** combinado com **SPA Responsiva (*Mobile First*, React + Tailwind CSS)** e **Workers Assíncronos desacoplados** para mensageria e rotinas periódicas. Essa escolha evita a complexidade prematura de microsserviços para uma equipe enxuta (`n = 6`, 15 canais de comunicação), mantendo fronteiras internas claras por domínio que permitem escalar horizontalmente na nuvem.

---

## 2. Modelo C4

### 2.1 Nível 1 — Diagrama de Contexto do Sistema
```mermaid
flowchart TB
    Rec["Recepcionista<br/>(Cadastro, Agenda, Fila, Balcão)"]
    Vet["Médico Veterinário<br/>(PEP, Prescrição, Vacinas, Internação)"]
    Ges["Gestor / Admin Clínica<br/>(KPIs, Estoque, Financeiro, CR-01, LGPD)"]
    Tut["Tutor do Pet<br/>(Recebe Lembretes 7d/1d e Pesquisa NPS)"]

    VetSys[["VetSys SaaS<br/>Plataforma Integrada de Gestão Veterinária"]]

    WA["API WhatsApp Business<br/>(Canal Primário — RF03)"]
    Mail["Gateway de E-mail<br/>(Fallback Contingência — Risco R2)"]
    Pay["Gateway de Pagamentos<br/>(Assinaturas SaaS & Cobranças)"]
    S3["Object Storage (S3 / R2)<br/>(Exames: Imagens e PDFs)"]

    Rec --> VetSys
    Vet --> VetSys
    Ges --> VetSys
    VetSys -->|Notificações & NPS| Tut

    VetSys --> WA
    VetSys -.->|Failover Automático R2| Mail
    VetSys --> Pay
    VetSys --> S3
```

### 2.2 Nível 2 — Diagrama de Contêineres (Arquitetura Completa R1–R4)
```mermaid
flowchart LR
    Browser["Navegador Web<br/>(Desktop / Tablet / Mobile)<br/>React 19 + Tailwind CSS v4"]

    subgraph Cloud["Infraestrutura Cloud (AWS / GCP — SLA 99,9%)"]
        Proxy["Reverse Proxy / HTTPS TLS 1.3<br/>(Nginx / Load Balancer)"]
        API["VetSys API Server<br/>(Python 3.12+ / Flask + Gunicorn)<br/>REST JSON + RBAC + Regras de Negócio"]
        Worker["VetSys Worker Assíncrono<br/>(Python Celery/Dramatiq)<br/>Cron 7d/1d, Alertas FEFO, NPS"]
        DB[("Banco Relacional<br/>PostgreSQL 16+ (Prod) / SQLite (MVP)<br/>36 Tabelas + RLS + Exclusion Constraint")]
        Redis[("Redis<br/>Broker de Filas, Rate Limit & Cache")]
        Obj[("Object Storage<br/>S3 / R2 / Local Uploads<br/>Exames + Hash SHA-256")]
    end

    Browser -->|HTTPS JSON / Multipart| Proxy
    Proxy --> API
    API --> DB
    API --> Redis
    API --> Obj
    Redis --> Worker
    Worker --> DB
```

### 2.3 Nível 3 — Componentes Internos da API Python (`backend/app/`)
```mermaid
flowchart TB
    HTTP["Camada de Transporte (routes/api.py)<br/>Validação de payload, HTTP 200/201/400/403/404/409"]
    MW["Middlewares Transversais (Prod R2+)<br/>Auth JWT/Session · RBAC · Tenant Context (clinica_id) · Auditoria LGPD"]

    subgraph Domain["Camada de Serviços de Domínio (services/)"]
        S1["tutores_service<br/>(US01 / RF01 / LGPD)"]
        S2["agenda_service<br/>(US02 / RF02 / Anti-Choque 409)"]
        S3["pep_service<br/>(US03 / PEP Enxuto / Exames)"]
        S4["estoque_service<br/>(US04 / Lotes FEFO / Alertas)"]
        S5["lembretes_service<br/>(US05 / RF03 / Adapter + R2)"]
        S6["kpis_service<br/>(KPIs / Health / Onboarding R1)"]
        S7["importacao_service<br/>(CR-01 / Preview + Rollback R3)"]
        S8["financeiro_nps_service (R2/R3)<br/>(Faturas, Pagamentos, NPS)"]
    end

    Adapters["Camada de Adaptadores Externos<br/>WhatsAppProvider · EmailFallbackProvider · StorageAdapter"]
    DBLayer["Camada de Persistência (db/)<br/>db_session (ACID), Migrations, Seeds, RLS"]

    HTTP --> MW
    MW --> S1 & S2 & S3 & S4 & S5 & S6 & S7 & S8
    S5 --> Adapters
    S3 --> Adapters
    S1 & S2 & S3 & S4 & S5 & S6 & S7 & S8 --> DBLayer
```

---

## 3. Diagramas Comportamentais dos Fluxos Críticos

### 3.1 Sequência — Agendamento Anti-Choque (`RF02 / RF13 / RN01`)
```mermaid
sequenceDiagram
    actor Rec as Recepcionista
    participant UI as AgendaView (Tailwind)
    participant API as POST /api/agendamentos
    participant Svc as agenda_service
    participant DB as Banco Relacional

    Rec->>UI: Seleciona Pet, Veterinário, Tipo e Horário
    UI->>API: Envia payload + tempo_cadastro_seg
    API->>Svc: create_agendamento(payload)
    Svc->>DB: Verifica sobreposição [início, fim) p/ veterinário/sala (status != cancelado)
    alt Existe Conflito de Horário
        DB-->>Svc: Retorna agendamento conflitante
        Svc-->>API: Lança ScheduleConflictError
        API-->>UI: HTTP 409 Conflict (SCHEDULE_CONFLICT)
        UI-->>Rec: Exibe alerta claro com nome do pet/horário conflitante
    else Horário Livre
        Svc->>DB: INSERT agendamentos + atualiza onboarding (agendamento)
        DB-->>Svc: Registro persistido (COMMIT)
        Svc-->>API: Retorna agendamento criado
        API-->>UI: HTTP 201 Created
        UI-->>Rec: Exibe card colorido + tempo de cadastro (< 45s)
    end
```

### 3.2 Sequência — Motor de Lembretes 7d/1d com LGPD e Fallback R2 (`RF03 / RF35–RF37`)
```mermaid
sequenceDiagram
    participant Trigger as Cron Diário / Botão Manual
    participant Svc as lembretes_service
    participant DB as Banco Relacional
    participant WA as WhatsAppProvider (Adapter)
    participant Mail as EmailFallbackProvider (R2)

    Trigger->>Svc: disparar_lembretes()
    Svc->>DB: Busca vacinas e consultas em janela +7d ou +1d
    loop Para cada evento elegível
        Svc->>DB: Verifica idempotency_key (anti-spam)
        alt Já enviado anteriormente
            Svc->>Svc: Ignora duplicado
        else Tutor sem consentimento LGPD
            Svc->>DB: Grava log status = BLOQUEADO_LGPD
        else Tutor com consentimento LGPD ativo
            Svc->>WA: send(telefone, mensagem)
            alt WhatsApp responde OK
                WA-->>Svc: ok = true
                Svc->>DB: Grava log status = ENVIADO
            else WhatsApp falha / indisponível (Risco R2)
                WA-->>Svc: ok = false (erro/timeout)
                Svc->>Mail: send(email, mensagem)
                Mail-->>Svc: ok = true
                Svc->>DB: Grava log status = FALLBACK_EMAIL
            end
        end
    end
    Svc-->>Trigger: Relatório de processados e duplicados ignorados
```

### 3.3 Sequência — Importação Assistida CSV com Rollback Atômico (`CR-01 / R3`)
```mermaid
sequenceDiagram
    actor Admin as Admin Clínica
    participant UI as ImportacaoCR01View
    participant API as /api/importacao/*
    participant Svc as importacao_service
    participant DB as Banco Relacional

    Admin->>UI: Carrega CSV e clica "1. Validar Preview"
    UI->>API: POST /api/importacao/preview
    API->>Svc: preview_csv_import(csv_text)
    Svc-->>UI: Retorna total_linhas, validas, erros[] (sem gravar)

    Admin->>UI: Clica "2. Confirmar Migração Atômica"
    UI->>API: POST /api/importacao/confirmar
    API->>Svc: confirmar_csv_import(csv_text)
    alt Qualquer linha com erro de validação
        Svc->>DB: Registra auditoria status = ROLLBACK (0 registros inseridos)
        API-->>UI: HTTP 400 (Rollback preventivo R3)
    else 100% das linhas válidas
        Svc->>DB: BEGIN TRANSACTION -> INSERT tutores, pets, prontuarios + log CONCLUIDA -> COMMIT
        API-->>UI: HTTP 201 Created (importados = N)
    end
```

### 3.4 Diagrama de Estados — Ciclo de Vida do Agendamento
```mermaid
stateDiagram-v2
    [*] --> agendado: Recepção cria agendamento (HTTP 201)
    agendado --> confirmado: Tutor confirma via lembrete (R2)
    agendado --> cancelado: Cancelamento (libera horário + aciona fila_espera)
    confirmado --> cancelado: Cancelamento
    agendado --> em_atendimento: Check-in na clínica
    confirmado --> em_atendimento: Check-in na clínica
    confirmado --> nao_compareceu: No-show registrado
    em_atendimento --> concluido: PEP finalizado (+ fatura / pesquisa NPS)
    cancelado --> [*]
    nao_compareceu --> [*]
    concluido --> [*]
```

---

## 4. Topologia de Implantação, Segurança e Observabilidade

- **Ambientes Isolados:** `local` (SQLite + Vite HMR) → `staging` (Docker + PostgreSQL réplica de homologação para validar migrations e restores) → `production` (AWS/GCP com TLS 1.3, PostgreSQL gerenciado Multi-AZ, Object Storage privado e backups PITR).
- **Segurança em Profundidade:** TLS 1.3 na borda, CORS restrito por origem em produção, autenticação JWT/cookie `HttpOnly`, RBAC + PostgreSQL RLS por `clinica_id`, SQL 100% parametrizado, upload validado por extensão/tamanho/hash e `0` vulnerabilidades críticas.
- **Observabilidade (SLA 99,9%):** Endpoint `GET /health` monitorado externamente a cada 60s verificando latência da query `SELECT 1`; logs estruturados em JSON contendo `request_id`, `clinica_id`, `usuario_id` e `duration_ms`.
