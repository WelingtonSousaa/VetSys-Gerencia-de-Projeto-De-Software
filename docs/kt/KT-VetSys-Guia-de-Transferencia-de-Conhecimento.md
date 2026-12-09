# Guia de Knowledge Transfer (KT) e Onboarding Técnico — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `KT-VETSYS-001` |
| **Versão** | `1.0 — Onboarding de Engenharia e Continuidade Operacional` |
| **Data** | `08/12/2026` |
| **Público-Alvo** | Novos Desenvolvedores Full-Stack, QA, UX/UI, DevOps e Gerente de Projetos |
| **Risco Mitigado** | **RBS Gerencial (Incremento 2):** *Desenvolvedor Sênior abandona o projeto em andamento* |

---

## 1. Propósito deste Documento
Este guia permite que qualquer novo membro técnico assuma o projeto **VetSys** e esteja produtivo (rodando o sistema, executando os testes e fazendo a primeira contribuição segura) em **menos de 30 minutos**, eliminando dependência de conhecimento tácito (*Bus Factor = 1*).

---

## 2. Mapa Central da Documentação do Projeto

Antes de alterar código, consulte o documento certo para cada dúvida:

| Preciso entender... | Documento de Referência |
| :--- | :--- |
| Regras de negócio, RFs, RNFs, RBAC, BDD e Rastreabilidade | `docs/requirements/SRS-VetSys-Especificacao-de-Requisitos.md` |
| Arquitetura C4, fluxos de sequência e estados | `docs/architecture/ARCHITECTURE-VetSys-C4-e-Fluxos.md` |
| *Por que* escolhemos Python, Tailwind, PostgreSQL, Adapter, RLS | `docs/architecture/ADRs-VetSys-Decisoes-Arquiteturais.md` |
| Contrato exato de rotas e JSON da API | `docs/api/openapi.yaml` |
| Modelo ER completo (36 tabelas) | `docs/er-model/vetsys-er-completo.dbml` e `docs/er-model/vetsys-er-completo.pdf` |
| Estratégia de Banco (SQLite MVP → PostgreSQL Prod, RLS, Backup) | `docs/database/DATABASE-VetSys-Arquitetura-e-Dicionario.md` |
| Cores Tailwind, responsividade Mobile First e UX anti-rejeição (R1) | `docs/design/DESIGN-VetSys-Sistema-de-Design-e-UX.md` |
| Plano de Testes, casos `CT-01–CT-24` e roteiro manual de QA | `docs/tests/QA-VetSys-Plano-e-Guia-de-Testes.md` |
| Sprints, limites de WIP, DoD e cerimônias Scrum/Kanban | `docs/scrum-kanban-evidencias.md` |

---

## 3. Mapa de Pastas do Código-Fonte

```text
VetSys-Gerencia-de-Projeto-De-Software/
├── backend/
│   ├── requirements.txt          # Dependências Python (Flask, Flask-CORS, pytest)
│   ├── run.py                    # Ponto de entrada: sobe API + Front-end Tailwind na porta 8000
│   ├── app/
│   │   ├── config.py             # Paths, limites de upload (5 MB) e extensões permitidas
│   │   ├── main.py               # Factory create_app() + serve frontend/dist + /uploads
│   │   ├── db/
│   │   │   ├── connection.py     # Context manager transacional db_session() (ACID + FK ON)
│   │   │   ├── migrations.py     # Schema SQLite do MVP + onboarding padrão
│   │   │   └── seed.py           # Dados realistas iniciais (vets, tutores, pets, estoque, agenda)
│   │   ├── routes/api.py         # Endpoints REST + error handlers (400, 404, 409)
│   │   └── services/             # Toda a lógica de negócio desacoplada das rotas HTTP
│   └── tests/
│       ├── conftest.py           # Fixture de banco isolado em tmp_path por teste
│       └── test_vetsys_api.py    # Suíte automatizada cobrindo todos os fluxos críticos
└── frontend/
    ├── vite.config.js            # Proxy /api, /health e /uploads -> http://127.0.0.1:8000
    ├── src/
    │   ├── api.js                # Cliente HTTP centralizado
    │   ├── App.jsx               # Shell responsivo Mobile First + status /health
    │   └── components/           # 7 views independentes (1 por módulo funcional)
```

---

## 4. Setup do Ambiente em 5 Minutos

### Pré-requisitos
- **Python 3.11+** (validado no projeto em Python 3.15.2)
- **Node.js 20+** e **npm 10+**

### Passo a passo (Windows PowerShell)
```powershell
# 1. Criar ambiente virtual Python e instalar dependências
py -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# 2. Instalar dependências do Front-end Tailwind e compilar bundle
npm --prefix frontend install
npm --prefix frontend run build

# 3. Validar a suíte de testes automatizados (DoD)
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# 4. Subir a aplicação completa (http://127.0.0.1:8000)
.\backend\.venv\Scripts\python.exe backend\run.py
```

> **Modo Desenvolvimento (Hot Reload do Tailwind/React):** mantenha `backend\run.py` rodando no terminal 1 e execute `npm --prefix frontend run dev` no terminal 2 (acesse `http://localhost:5173`).

### Alternativa com Docker (Ambiente Isolado)
```powershell
docker compose up --build -d
# Verificar saúde e logs:
docker compose ps
docker compose logs -f vetsys
```

---

## 5. Como Evoluir o Sistema Sem Quebrar Nada

### 5.1 Fluxo para Adicionar uma Nova Funcionalidade (ex.: Release 2 — NPS ou Fila de Espera)
1. **Banco de Dados:** Crie a nova tabela ou coluna opcional (nunca apague colunas em uso) seguindo o schema alvo de `docs/er-model/vetsys-er-completo.dbml` (no MVP em `migrations.py`; em produção via migration `alembic revision`).
2. **Serviço de Domínio:** Crie `backend/app/services/<modulo>_service.py` isolando regras de negócio e lançando `ValidationError` (`400`), `LookupError` (`404`) ou exceções específicas (`409`).
3. **Rota REST & Contrato:** Registre o endpoint em `backend/app/routes/api.py` e documente em `docs/api/openapi.yaml`.
4. **Teste Automatizado (Obrigatório — PDCA / DoD):** Adicione testes de caso feliz e caso de erro em `backend/tests/test_vetsys_api.py` e rode `pytest`.
5. **Interface Tailwind:** Adicione método em `frontend/src/api.js` e crie o componente responsivo em `frontend/src/components/` seguindo a paleta semântica de `docs/design/DESIGN-VetSys-Sistema-de-Design-e-UX.md`.

### 5.2 Convenções de Git, Branches e Pull Requests
- **Branches:** `main` (estável), `feat/<issue>-descricao`, `fix/<issue>-descricao`, `docs/<tema>`.
- **Commits Semânticos:** Sempre referenciar a issue do GitHub, ex.:
  - `feat(agenda): bloquear choque de horario por sala (#54)`
  - `fix(lembretes): corrigir timezone na janela de 1 dia (#57)`
  - `test(cr01): validar rollback quando CSV tem coluna faltando (#59)`
- **Checklist de PR (Definition of Done):**
  - [ ] `pytest` passando 100% sem falhas.
  - [ ] `npm --prefix frontend run build` sem erros.
  - [ ] Nenhum dado sensível (senhas, tokens, CPF real) commitado.
  - [ ] Documentação (`openapi.yaml` / SRS) atualizada se o contrato mudou.

---

## 6. Runbook de Troubleshooting e Resposta a Incidentes

| Sintoma | Causa Provável | Resolução Rápida |
| :--- | :--- | :--- |
| `Python was not found` no Windows | App Execution Alias da Microsoft Store sobrepondo o Python real | Usar `py` ou o caminho direto `.\backend\.venv\Scripts\python.exe`. |
| Página `/` retorna JSON em vez da interface Tailwind | Bundle de produção ainda não foi compilado | Executar `npm --prefix frontend run build` e recarregar `http://127.0.0.1:8000`. |
| Queda na API do WhatsApp (**Risco R2**) | Provedor externo indisponível ou token expirado | O `EmailFallbackProvider` assume automaticamente (`FALLBACK_EMAIL`). Verificar credenciais do gateway e retestar em `/api/lembretes/disparar`. |
| Erro `ROLLBACK` na migração CSV (**CR-01 / R3**) | Uma ou mais linhas do CSV possuem e-mail inválido ou campo obrigatório vazio | Ler a lista `erros[]` no Preview, corrigir a planilha e submeter novamente — o banco permanece 100% íntegro. |
| Resetar banco local para dados limpos de demonstração | Testes manuais alteraram muito os registros locais | Parar o servidor, apagar `backend/data/vetsys.db` e iniciar `backend/run.py` novamente (migrations + seed rodam automaticamente). |
