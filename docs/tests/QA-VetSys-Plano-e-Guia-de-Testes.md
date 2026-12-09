# Plano e Guia Completo de Testes e Qualidade (QA) — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `QA-VETSYS-001` |
| **Versão** | `1.0 — Plano Mestre + Roteiro Automatizado e Manual` |
| **Data** | `08/12/2026` |
| **Normas e Práticas** | ISO/IEC 25010:2023, Ciclo PDCA (Incremento 2), Definition of Done (Scrum) |
| **Suíte Automatizada** | `backend/tests/test_vetsys_api.py` (`pytest 9.2.0`) |
| **Issues Relacionadas** | `#51`, `#53`–`#60` (especialmente `#60 — QA & DevOps`) |

---

## 1. Estratégia de Qualidade (ISO/IEC 25010 + Ciclo PDCA)

No Incremento 2 estabeleceu-se que **corrigir defeitos em produção custa até 100x mais do que na fase de requisitos/desenvolvimento**. Por isso, a estratégia de QA do VetSys opera em ciclo contínuo **PDCA** incorporado à **Definition of Done (DoD)**:

- **Plan:** Definir critérios de aceite objetivos e casos de teste antes de encerrar qualquer User Story ou Change Request.
- **Do:** Executar a suíte automatizada (`pytest`), build de produção (`vite build`) e smoke test HTTP a cada incremento.
- **Check:** Verificar densidade de defeitos, vulnerabilidades (`0` críticas), latência (`/health`) e métricas ISO 25010 (agendamento `< 45s`, onboarding `≥ 95%`).
- **Act:** Transformar todo bug ou risco descoberto (ex.: falha da API WhatsApp R2, erro de CSV R3, upload inválido) em teste de regressão permanente na suíte automatizada.

### Pirâmide de Testes do VetSys

```mermaid
flowchart TB
    E2E["Testes E2E / Exploratórios no Navegador (Fluxos UI + Responsividade Mobile)"]
    SMOKE["Smoke Test HTTP Live (Servidor Python + Bundle Tailwind + /health)"]
    INT["Testes de Integração API REST + SQLite (pytest — 8 fluxos ponta a ponta)"]
    UNIT["Testes Unitários de Regras Críticas (Choque 409, 7d/1d, Fallback R2, FEFO, Rollback CR-01)"]
    E2E --> SMOKE --> INT --> UNIT
```

---

## 2. Como Executar os Testes e Validações

### 2.1 Suíte Automatizada do Back-end (`pytest`)
Cada execução cria um banco SQLite limpo e isolado em diretório temporário (`tmp_path`), executa migrations + seed e valida todos os fluxos de negócio sem poluir o banco local:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
**Resultado esperado:** `8 passed` em < 2 segundos (0 falhas, 0 warnings críticos).

### 2.2 Build de Produção e Auditoria do Front-end (Tailwind + React)
```powershell
npm --prefix frontend run build
npm --prefix frontend audit
```
**Resultado esperado:** Build gerado em `frontend/dist` com **0 erros** e **0 vulnerabilidades críticas** (`RNF09`).

### 2.3 Smoke Test do Servidor Integrado (Python + Tailwind)
1. Subir o servidor em um terminal:
   ```powershell
   .\backend\.venv\Scripts\python.exe backend\run.py
   ```
2. Validar no navegador ou terminal:
   - `http://127.0.0.1:8000/` → HTTP `200 OK` (interface Tailwind carregada).
   - `http://127.0.0.1:8000/health` → HTTP `200 OK` com `{"status": "ok", "database": "connected", "sla_target": "99.9%"}`.
   - `http://127.0.0.1:8000/api/kpis` → HTTP `200 OK` com métricas operacionais, ISO 25010 e EVM.

---

## 3. Catálogo de Casos de Teste (`CT-01` a `CT-24`)

### 3.1 Casos Automatizados Implementados (`backend/tests/test_vetsys_api.py`)

| ID | Módulo / Issue | Cenário Testado | Entrada / Ação | Resultado Esperado | Requisito / Risco | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **CT-01** | Saúde (`#51`) | Healthcheck e conectividade BD | `GET /health` | HTTP `200`, `status="ok"`, `database="connected"`, `sla_target="99.9%"`. | RNF01 | Passou |
| **CT-02** | US01 (`#53`) | Cadastro de Tutor com LGPD e máscara CPF | `POST /api/tutores` com CPF e `consentimento_lgpd=true` | HTTP `201`, `cpf_mascarado="***.222.333-**"`, `consentimento_lgpd=true`. | RF01, RF11 | Passou |
| **CT-03** | US01 (`#53`) | Vínculo 1:N (2 pets no mesmo tutor) e busca por pet | `POST /api/pets` (2x) + `GET /api/tutores?q=Pipoca` | Retorna 1 tutor contendo lista com os 2 pets vinculados. | RF01, RF09 | Passou |
| **CT-04** | US01 (`#53`) | Bloqueio de e-mail duplicado | `POST /api/tutores` com e-mail já cadastrado | HTTP `400` com mensagem clara de duplicidade. | RF01 | Passou |
| **CT-05** | US02 (`#54`) | Bloqueio de choque de horário mesmo veterinário | Agendar às `15:00` (30m) e tentar `15:15` com mesmo vet | HTTP `409 Conflict` (`code="SCHEDULE_CONFLICT"`). | RF02, RF13, RN01 | Passou |
| **CT-06** | US02 (`#54`) | Horário simultâneo permitido para outro veterinário | Agendar às `15:15` com `veterinario_id=2` | HTTP `201 Created` sem conflito. | RF13, RN01 | Passou |
| **CT-07** | US02 (`#54`) | Reagendamento e cancelamento liberando status | `PUT /api/agendamentos/:id` (nova hora, depois `cancelado`) | HTTP `200`, horário e status atualizados corretamente. | RF02, RN01 | Passou |
| **CT-08** | US03 (`#55`) | Registro de PEP enxuto (somente essenciais) | `POST /api/pets/1/prontuarios` com queixa + conduta + vacina | HTTP `201`, peso do pet atualizado, vacina salva. | RF18, RF22, R1 | Passou |
| **CT-09** | US03 (`#55`) | Upload válido de exame (`.png`) | `POST /api/prontuarios/:id/exames` multipart PNG | HTTP `201`, retorna URL `/uploads/...` acessível no histórico. | RF24, RN10 | Passou |
| **CT-10** | US03 (`#55`) | Bloqueio de upload malicioso (`.exe`) | `POST /api/prontuarios/:id/exames` arquivo `.exe` | HTTP `400`, arquivo recusado (Segurança ISO 25010). | RF24, RNF13, RN10 | Passou |
| **CT-11** | US04 (`#56`) | Alertas automáticos de validade e estoque baixo | `GET /api/estoque` + `POST /api/estoque` vencendo em 15d | Classifica `VENCIDO`, `VENCIMENTO_PROXIMO` e `ESTOQUE_BAIXO`. | RF27, RF28, RN06 | Passou |
| **CT-12** | US04 (`#56`) | Bloqueio de saldo negativo no estoque | `POST /api/estoque/:id/movimentacoes` saída > saldo | HTTP `400`, saldo preservado sem ficar negativo. | RF29, RN05 | Passou |
| **CT-13** | US05 (`#57`) | Falha WhatsApp aciona fallback E-mail (R2) | `POST /api/lembretes/disparar` com `simular_falha_whatsapp=true` | Tutores com LGPD recebem status `FALLBACK_EMAIL`. | RF03, RF37, R2 | Passou |
| **CT-14** | US05 (`#57`) | Bloqueio LGPD no motor de lembretes | Tutor seed `Roberto Alves` (`consentimento_lgpd=0`) | Status `BLOQUEADO_LGPD`, canal efetivo `nenhum`. | RF36, RN02 | Passou |
| **CT-15** | US05 (`#57`) | Idempotência anti-spam | Reexecutar `POST /api/lembretes/disparar` no mesmo dia | `total_processados=0`, `ignorados_duplicados >= 3`. | RF35, RN03 | Passou |
| **CT-16** | KPIs (`#58`) | KPIs ISO 25010, EVM e conclusão de Onboarding | `GET /api/kpis` + `PUT /api/onboarding/*` (3 passos) | `atende_meta_agendamento=true`, `vulnerabilidades_criticas=0`, `onboarding=100%`. | RF08, RF42, R1 | Passou |
| **CT-17** | CR-01 (`#59`) | Preview detecta erro CSV e confirmação faz Rollback | CSV com 1 linha válida + 1 e-mail inválido | Preview `pode_importar=false`; confirmar retorna `400`, grava **0** registros e loga `ROLLBACK`. | RF40, RF41, RN07, R3 | Passou |
| **CT-18** | CR-01 (`#59`) | Importação CSV válida em transação atômica | Baixar `/api/importacao/modelo` e confirmar | HTTP `201`, `importados=2`, loga `CONCLUIDA`. | RF39, RF41, CR-01 | Passou |

### 3.2 Casos de Teste de Interface, Usabilidade, Segurança e Releases Futuras (`CT-19` a `CT-24`)

| ID | Categoria | Cenário | Critério de Aprovação | Requisito |
| :--- | :--- | :--- | :--- | :--- |
| **CT-19** | Usabilidade (`ISO 25010`) | Cronometragem real de agendamento na recepção | Recepcionista cria novo agendamento na tela *Agenda Inteligente* em **< 45 segundos** (confirmado no toast de tempo). | RNF05, RF17 |
| **CT-20** | Responsividade (`Mobile First`) | Visualização em viewport Mobile (`375×812`) e Tablet (`768×1024`) | Menu hambúrguer abre/fecha suavemente, formulários não cortam campos e tabelas rolam horizontalmente sem quebrar layout. | RNF02 |
| **CT-21** | Drag-and-Drop (`US02`) | Arrastar card de consulta para outro dia na visão semanal | Card move para o novo dia preservando horário; se houver conflito no dia destino, exibe alerta vermelho `409` sem mover. | RF02, RF13 |
| **CT-22** | Segurança (`OWASP`) | Tentativa de SQL Injection na busca de tutores (`' OR '1'='1`) | Busca trata string literalmente via query parametrizada, retornando lista vazia sem erro `500`. | RNF11 |
| **CT-23** | Multi-Tenancy (`Release 2`) | Tentativa de leitura cross-tenant via ID de outra clínica | PostgreSQL RLS + middleware RBAC bloqueiam com HTTP `403`/`404`. | RF04, RF05 |
| **CT-24** | Performance (`Release 2+`) | Teste de carga leve (50 requisições concorrentes em `/api/tutores` e `/api/agendamentos`) | Latência `p95 ≤ 300 ms` e taxa de erro `0%`. | RNF14 |

---

## 4. Roteiro Passo a Passo de Teste Manual (Demonstração no Navegador)

Use este roteiro para validar ou apresentar o VetSys funcionando ao vivo em `http://127.0.0.1:8000`:

1. **Dashboard & KPIs (2 min):**
   - Verifique o indicador verde **"Online 99,9%"** na barra lateral e a latência do banco no topo.
   - Observe os 3 passos do **Onboarding Assistido** e o card de **Baseline EVM** (`BAC R$ 65.000`, `SPI 0,80`, `CPI 0,86`).
2. **Tutores & Pets — US01 (2 min):**
   - Cadastre um novo tutor com CPF preenchido e checkbox LGPD marcado → verifique o CPF mascarado (`***.XXX.XXX-**`) no card.
   - Vincule um pet a esse tutor e digite o nome do pet na barra de busca → confirme a filtragem instantânea.
3. **Agenda Inteligente — US02 (3 min):**
   - Crie uma consulta para hoje às `16:00` com a *Dra. Mariana Costa* → confira o aviso verde informando o tempo em segundos (`< 45s`).
   - Tente criar outra consulta no **mesmo dia e horário (`16:00`)** com a mesma médica → confirme o bloqueio vermelho (**Choque de horário — HTTP 409**).
   - Na visão semanal, arraste um card para a coluna do dia seguinte e confirme o reagendamento.
4. **Prontuário Eletrônico (PEP) — US03 (2 min):**
   - Selecione o pet *Thor*, preencha apenas **Queixa** e **Conduta** (+ opcionalmente uma vacina) e salve.
   - Clique em **Anexar Exame** e envie uma imagem `.png`/`.jpg` → confirme o link clicável do anexo no histórico.
5. **Estoque & Validade — US04 (1 min):**
   - Clique na aba **Críticos** → veja o item vencido destacado em vermelho (`VENCIDO`).
   - Clique em `+1` e `-1` em um item e observe a atualização imediata do saldo e dos badges.
6. **Lembretes 7d/1d + Queda WhatsApp (R2) — US05 (2 min):**
   - Marque a opção **"Simular queda da API WhatsApp (Risco R2)"**.
   - Clique em **Executar Disparos Elegíveis** → observe no histórico os cards com badge âmbar **`FALLBACK_EMAIL`** (tutores com LGPD) e badge vermelho **`BLOQUEADO_LGPD`** (tutor *Roberto Alves* / pet *Rex*).
   - Clique novamente em **Executar Disparos Elegíveis** → confirme que **0 duplicados** foram enviados (idempotência anti-spam).
7. **Migração CSV — CR-01 / R3 (2 min):**
   - Na caixa de texto do CSV já carregada com o modelo, apague o `@` de um e-mail na linha 2.
   - Clique em **1. Validar Preview** → veja o alerta indicando exatamente a linha inválida.
   - Clique em **2. Confirmar Migração Atômica** → veja o erro vermelho confirmando **ROLLBACK completo** registrado na Auditoria abaixo.
   - Corrija o e-mail, valide o preview (verde) e confirme → veja o status **`CONCLUIDA`** e os novos tutores/pets disponíveis na aba *Tutores & Pets*!

---

## 5. Critérios de Aceite da Release e Gestão de Defeitos

### Critérios de Saída (Release Gate — DoD)
Uma versão do VetSys só é liberada quando atender **100%** dos critérios abaixo:
- [ ] **100%** dos testes automatizados (`pytest`) passando sem `skip` indevido.
- [ ] **0** defeitos de severidade *Crítica* ou *Alta* abertos.
- [ ] **0** vulnerabilidades críticas reportadas por auditoria de pacotes (`npm audit`).
- [ ] Build de produção (`vite build`) concluído sem erros e smoke test `/health` retornando `200 OK`.

### Classificação de Severidade de Defeitos
| Severidade | Definição | SLA de Correção |
| :--- | :--- | :--- |
| **S1 — Crítico** | Vazamento de dados LGPD, corrupção de banco/prontuário, choque de agenda permitido ou servidor fora do ar. | Imediato (bloqueia release) |
| **S2 — Alto** | Falha em módulo core (PEP, Estoque, Lembretes R2 ou CR-01) sem contorno viável. | Dentro da Sprint atual |
| **S3 — Médio** | Erro de validação secundário ou inconsistência visual em tablet/mobile com contorno possível. | Próxima Sprint |
| **S4 — Baixo** | Ajuste cosmético, texto ou melhoria de microcopy sem impacto funcional. | Backlog priorizado |
