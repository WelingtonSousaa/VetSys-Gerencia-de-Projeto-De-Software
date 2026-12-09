# Documentação de Arquitetura de Banco de Dados — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `DB-VETSYS-001` |
| **Versão** | `3.0 — MVP (SQLite) + Arquitetura de Produção (PostgreSQL 16+)` |
| **Data** | `08/12/2026` |
| **Modelo ER Fonte (DBML)** | `docs/er-model/vetsys-er-completo.dbml` |
| **Requisitos Relacionados** | `docs/requirements/SRS-VetSys-Especificacao-de-Requisitos.md` |

---

## 1. Estratégia Tecnológica e Justificativa

O VetSys adota uma estratégia de persistência **em duas fases**, equilibrando agilidade de prototipação no MVP com robustez enterprise em produção:

| Camada | Ambiente MVP / Local (Release 1) | Ambiente de Produção SaaS (Releases 2–4) | Justificativa Técnica |
| :--- | :--- | :--- | :--- |
| **Banco Relacional Principal** | **SQLite 3** (`PRAGMA foreign_keys = ON`) | **PostgreSQL 16+** (AWS RDS / Cloud SQL / Supabase) | Integridade ACID, *Row-Level Security* (multi-tenant), *Exclusion Constraints* (anti-choque), `JSONB` e licença open-source (OPEX reduzido). |
| **Arquivos de Exames (Binários)** | Diretório local `backend/uploads/` | **Object Storage** (Amazon S3 / Cloudflare R2 / GCS) | Evita inflar o banco com fotos e PDFs; banco guarda apenas `storage_key`, `tipo_mime`, `tamanho_bytes` e `hash_sha256`. |
| **Filas / Cache Assíncrono** | Execução síncrona controlada via API | **Redis** (+ Celery / Dramatiq em Python) | Processamento escalável de lembretes 7d/1d e retentativas de fallback WhatsApp → E-mail (**Risco R2**). |
| **Migrations** | `backend/app/db/migrations.py` | **Alembic** (SQLAlchemy) | Evolução incremental e reversível de schema sem perda de dados. |

---

## 2. Organização dos Domínios (36 Tabelas / 8 TableGroups)

O modelo completo definido em `docs/er-model/vetsys-er-completo.dbml` organiza as 36 tabelas em 8 domínios desacoplados por chaves estrangeiras opcionais entre módulos (permitindo ativação progressiva por release):

```mermaid
flowchart TB
    SAAS["1. SaaS, Acesso & LGPD (6 tabelas)"] --> CRM["2. CRM: Tutores & Pets (3 tabelas)"]
    SAAS --> AG["3. Agenda & Corpo Clínico (5 tabelas)"]
    CRM --> AG
    CRM --> PEP["4. PEP, Vacinas, Exames & Internação (8 tabelas)"]
    AG --> PEP
    EST["5. Estoque FEFO & Fornecedores (4 tabelas)"] --> PEP
    AG --> FIN["6. Financeiro da Clínica (4 tabelas)"]
    PEP --> COM["7. Lembretes 7d/1d, Fallback R2 & NPS (4 tabelas)"]
    AG --> COM
    MIG["8. Migração CR-01 & Auditoria R3 (2 tabelas)"] -.-> CRM
    MIG -.-> PEP
```

### Resumo das Entidades por Domínio

| Domínio | Tabelas | Responsabilidade Principal |
| :--- | :--- | :--- |
| **1. SaaS, Acesso & LGPD** | `planos_saas`, `clinicas`, `assinaturas_faturas`, `usuarios`, `auditoria_logs`, `onboarding_progresso` | Multi-tenancy (`clinica_id`), RBAC, faturamento SaaS, auditoria imutável LGPD e acompanhamento do onboarding (≥ 95% — R1). |
| **2. CRM Clínico** | `tutores`, `termos_consentimento_lgpd`, `pets` | Relação 1:N Tutor → Pets (`RF01`), CPF cifrado/mascarado e histórico versionado de consentimento LGPD. |
| **3. Agenda & Recepção** | `veterinarios`, `salas_consultorios`, `horarios_disponibilidade`, `agendamentos`, `fila_espera` | Calendário por cores (`RF02`), bloqueio de choque por médico/sala (`RN01`), fila de encaixe e telemetria `< 45s`. |
| **4. PEP & Internação** | `prontuarios`, `prescricoes`, `prescricao_itens`, `carteira_vacinas`, `exames_solicitacoes`, `exames_anexos`, `internacoes`, `evolucoes_internacao` | Histórico enxuto (R1), modo híbrido CR-01, receituário, carteira de vacinas ligada ao lote e anexos com `SHA-256`. |
| **5. Estoque FEFO** | `fornecedores`, `produtos_insumos`, `estoque_lotes`, `estoque_movimentacoes` | Controle por lote e validade (`FEFO`), alertas automáticos (`<= 30d`, vencido, baixo) e saldo sempre `>= 0`. |
| **6. Financeiro Clínica** | `servicos_tabela`, `atendimentos_faturas`, `fatura_itens`, `pagamentos` | Catálogo de preços, fechamento de atendimentos e pagamentos múltiplos (PIX, cartão, dinheiro, plano pet). |
| **7. Lembretes & NPS** | `regras_lembrete`, `provedores_mensageria`, `lembretes_enviados`, `pesquisas_nps` | Motor 7d/1d (`RF03`), `idempotency_key` anti-spam, padrão Adapter com failover R2 e coleta de NPS (BSC). |
| **8. Migração CR-01** | `importacoes_lotes`, `importacoes_erros_linha` | Preview sem gravação, importação atômica com rollback total (**R3**) e log de erros linha a linha. |

---

## 3. Regras Críticas de Integridade e Recursos PostgreSQL

### 3.1 Bloqueio de Choque de Horário no Banco (`RN01`)
Além da validação na API Python (`HTTP 409 Conflict`), em produção no PostgreSQL recomenda-se reforçar a regra com **Exclusion Constraint** via `btree_gist`, eliminando qualquer condição de corrida (*race condition*):

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE agendamentos
ADD CONSTRAINT no_vet_schedule_overlap
EXCLUDE USING gist (
  clinica_id WITH =,
  veterinario_id WITH =,
  tstzrange(data_hora_inicio, data_hora_fim, '[)') WITH &&
)
WHERE (status <> 'cancelado');
```

### 3.2 Isolamento Multi-Tenant com Row-Level Security (`RF04` / LGPD)
Cada sessão autenticada define `app.current_clinica_id` na transação, garantindo blindagem no motor SQL:

```sql
ALTER TABLE tutores ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_tutores ON tutores
USING (clinica_id = current_setting('app.current_clinica_id')::bigint);
```

### 3.3 Idempotência Anti-Spam (`RF03 / RN03`)
- No **MVP (SQLite):** `UNIQUE (tipo_evento, referencia_id, janela_dias)` na tabela `lembretes_enviados`.
- Em **Produção (PostgreSQL):** coluna `idempotency_key VARCHAR(120) UNIQUE NOT NULL` (ex.: `clinica:12:vacina:455:d7`), permitindo múltiplos workers paralelos sem duplicar disparos.

### 3.4 Integridade de Estoque e Transações Atômicas (`RN05 / RN07`)
- `CHECK (quantidade_atual >= 0)` impede saldo negativo mesmo sob chamadas concorrentes (em produção, usar `SELECT ... FOR UPDATE` no lote antes da baixa).
- Na importação **CR-01** (`importacao_service.py`), toda a gravação de tutores, pets e prontuários ocorre dentro de uma única transação (`db_session`); qualquer falha executa `ROLLBACK` total e registra o evento de auditoria.

### 3.5 Privacidade e Criptografia LGPD (`RF11 / RNF10`)
- **CPF:** armazenado cifrado com **AES-256** (`cpf_cifrado`) + `cpf_hash` (SHA-256 com *pepper* por tenant para busca exata sem descriptografar a tabela). Exibição padrão mascarada (`***.XXX.XXX-**`).
- **Senhas:** hash exclusivo com **Argon2id** ou **bcrypt** (nunca texto claro ou MD5/SHA1).
- **Retenção Legal:** registros clínicos (`prontuarios`, `exames_anexos`) utilizam desativação lógica/arquivamento (`ativo = false`), evitando `DELETE` físico indevido.

---

## 4. Estratégia de Indexação e Particionamento (Escalabilidade)

### Índices Essenciais
Todas as tabelas multi-tenant priorizam **índices compostos iniciando por `clinica_id`**:
- `tutores(clinica_id, email) UNIQUE`, `tutores(clinica_id, nome)`
- `pets(clinica_id, tutor_id)`, `pets(clinica_id, nome)`
- `agendamentos(clinica_id, veterinario_id, data_hora_inicio)` e `(clinica_id, status, data_hora_inicio)`
- `prontuarios(clinica_id, pet_id, criado_em)`
- `carteira_vacinas(clinica_id, proxima_dose_em)` — acelera a varredura diária de lembretes 7d/1d
- `estoque_lotes(clinica_id, data_validade)` — acelera a ordenação FEFO e alertas de vencimento

### Particionamento Temporal (Acima de 100 Clínicas)
As três tabelas de maior crescimento linear devem usar **particionamento declarativo mensal (`PARTITION BY RANGE (criado_em)`)** no PostgreSQL:
1. `auditoria_logs`
2. `lembretes_enviados`
3. `estoque_movimentacoes`

---

## 5. Mapeamento MVP (SQLite Atual) → Produção (PostgreSQL)

| Tabela no MVP Atual (`backend/app/db/migrations.py`) | Evolução no Modelo Completo (`vetsys-er-completo.dbml`) |
| :--- | :--- |
| `tutores` | `tutores` (+ `clinica_id`, `cpf_cifrado`, `cpf_hash`) + `termos_consentimento_lgpd` |
| `pets` | `pets` (+ `clinica_id`, `microchip`, `sexo`, `castrado`, `obito_em`) |
| `veterinarios` | `veterinarios` (+ `usuario_id`, `cor_calendario`) + `horarios_disponibilidade` |
| `agendamentos` | `agendamentos` (+ `sala_id`, `data_hora_fim`, `origem`) + `salas_consultorios` + `fila_espera` |
| `prontuarios` | `prontuarios` (+ sinais vitais, assinatura) + `prescricoes`/`prescricao_itens` + `carteira_vacinas` |
| `exames_anexos` | `exames_anexos` (+ `storage_key`, `hash_sha256`) + `exames_solicitacoes` |
| `estoque_itens` | Normalizado em `produtos_insumos` + `estoque_lotes` + `fornecedores` |
| `estoque_movimentacoes` | `estoque_movimentacoes` (+ `usuario_id`, `prontuario_id`, `saldo_anterior`, `saldo_posterior`) |
| `lembretes_enviados` | `lembretes_enviados` (+ `idempotency_key`, `provedor_tentado_id`, `provedor_efetivo_id`) + `regras_lembrete` + `provedores_mensageria` |
| `onboarding_progresso` | `onboarding_progresso` (+ `clinica_id`, `usuario_id`, `tempo_conclusao_seg`) |
| `importacoes_log` | `importacoes_lotes` + `importacoes_erros_linha` |

---

## 6. Backup, Continuidade e Disaster Recovery (`RNF01 / RNF03`)
- **Meta de SLA:** Disponibilidade **99,9%** monitorada via `/health` (verifica query `SELECT 1` e latência).
- **Backup Automatizado:** Snapshots diários completos + arquivamento contínuo de WAL (*Write-Ahead Logging*) para **Point-in-Time Recovery (PITR)**.
- **RPO (Recovery Point Objective):** ≤ **15 minutos**.
- **RTO (Recovery Time Objective):** ≤ **1 hora** (restauração automatizada em réplica gerenciada).
- **Teste de Restauração:** Simulação mensal de restore em ambiente de homologação (validando integridade de prontuários e contagem de registros).
