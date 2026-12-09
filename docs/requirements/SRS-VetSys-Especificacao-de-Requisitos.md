# Especificação de Requisitos de Software (SRS) — VetSys

**Sistema Integrado de Gestão para Clínicas Veterinárias (Plataforma SaaS)**

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `SRS-VETSYS-001` |
| **Versão** | `3.0 — Baseline Consolidada (Enterprise + MVP)` |
| **Data** | `08/12/2026` |
| **Organização** | TechVet Solutions |
| **Responsável / GP** | Welington Paulo de Sousa (Matrícula: 552546) |
| **Abordagem de Projeto** | Ciclo de Vida Híbrido (PMBOK + Scrumban) |
| **Normas de Referência** | ISO/IEC/IEEE 29148, ISO/IEC 25010:2023, LGPD (Lei nº 13.709/2018), PMBOK 7ª ed. |
| **Modelo de Dados Relacionado** | `docs/er-model/vetsys-er-completo.dbml` |
| **Quadro de Gestão (GitHub)** | https://github.com/users/WelingtonSousaa/projects/16 |

---

## Histórico de Revisões

| Versão | Data | Autor | Descrição das Alterações |
| :---: | :---: | :--- | :--- |
| `1.0` | 22/09/2026 | Welington Sousa | Definição inicial de escopo, RF01–RF03, RNF01–RNF02, US01–US02 e EAP 1.0 (Incremento 1). |
| `2.0` | 20/10/2026 | Welington Sousa | Incorporação das métricas ISO/IEC 25010:2023, ciclo PDCA/DoD, EVM e riscos R1–R3 (Incremento 2). |
| `3.0` | 08/12/2026 | Welington Sousa | Consolidação enterprise completa (36 entidades ER, RF01–RF42, RN01–RN15, RNF01–RNF24, CR-01, BDD e Matriz de Rastreabilidade) alinhada ao MVP funcional e roadmap R1–R4 (Incremento 3). |

---

## Sumário

1. [Introdução e Visão Geral do Produto](#1-introdução-e-visão-geral-do-produto)
2. [Perfis de Usuários, Personas e Matriz RBAC](#2-perfis-de-usuários-personas-e-matriz-rbac)
3. [Requisitos Funcionais (RF01 a RF42)](#3-requisitos-funcionais-rf01-a-rf42)
4. [Regras de Negócio (RN01 a RN15)](#4-regras-de-negócio-rn01-a-rn15)
5. [Requisitos Não Funcionais — ISO/IEC 25010:2023 (RNF01 a RNF24)](#5-requisitos-não-funcionais--isoiec-250102023-rnf01-a-rnf24)
6. [Product Backlog, Histórias de Usuário e Critérios BDD](#6-product-backlog-histórias-de-usuário-e-critérios-bdd)
7. [Requisitos de Interfaces Externas e Integrações](#7-requisitos-de-interfaces-externas-e-integrações)
8. [Matriz de Rastreabilidade de Requisitos (RTM)](#8-matriz-de-rastreabilidade-de-requisitos-rtm)
9. [Plano de Evolução Incremental por Releases (R1 a R4)](#9-plano-de-evolução-incremental-por-releases-r1-a-r4)

---

## 1. Introdução e Visão Geral do Produto

### 1.1 Propósito
Este documento estabelece a **Especificação de Requisitos de Software (SRS)** completa do **VetSys**, servindo como contrato técnico e funcional entre a diretoria patrocinadora (TechVet Solutions), o Gerente de Projetos, a equipe multidisciplinar de engenharia (`2 Devs Full-Stack`, `1 QA`, `1 UX/UI`, `1 DevOps`) e as clínicas veterinárias clientes.

O documento cobre tanto o **núcleo já validado no MVP (Release 1)** quanto a **arquitetura-alvo completa de produção (Releases 2 a 4)** mapeada nas 36 entidades do modelo ER (`docs/er-model/vetsys-er-completo.dbml`).

### 1.2 Problema de Negócio e Objetivos Estratégicos
Clínicas veterinárias de pequeno e médio porte perdem atualmente até **15% do faturamento mensal potencial** devido a prontuários físicos em papel, ociosidade de agenda, esquecimento de retornos/vacinas e vencimento de medicamentos no estoque.

**Metas mensuráveis do produto (Business Case & Balanced Scorecard):**
- **Eficiência Operacional:** Redução de **30%** no tempo gasto em rotinas administrativas diárias e digitalização **100% paperless**.
- **Retenção de Clientes:** Aumento de **20%** na taxa de retorno de tutores via automação de lembretes (7 dias e 1 dia antes) e elevação contínua do **NPS**.
- **Controle de Perdas:** Redução do desperdício de insumos e medicamentos vencidos a **próximo de 0%**.
- **Viabilidade Financeira:** Orçamento-base (`CAPEX / BAC`) de **R$ 65.000,00**, prazo de **6 meses (12 Sprints)**, `VPL` projetado de **R$ 46.119,45**, `TIR` de **42% a.a.** e `Payback` de **1 ano e 7 meses**.

### 1.3 Fronteiras do Escopo

| Dentro do Escopo (Incluído) | Fora do Escopo (Excluído) |
| :--- | :--- |
| Aplicação web SaaS multi-tenant responsiva (*Mobile First*) acessível via navegador em desktop, tablet e smartphone. | Aquisição, fornecimento ou manutenção de hardware (computadores, tablets, impressoras térmicas ou leitores físicos) para as clínicas. |
| Gestão de Tutores/Pets (1:N), Agenda Inteligente, PEP, Vacinação, Exames, Internação, Estoque FEFO, Financeiro da clínica, Lembretes 7d/1d com fallback, NPS e Importação CSV assistida (CR-01). | Desenvolvimento de aplicativos nativos para publicação em lojas móveis (Apple App Store / Google Play Store). |
| Hospedagem em nuvem (AWS/GCP), monitoramento `/health`, conformidade LGPD e onboarding assistido online. | Integração contábil/fiscal direta com prefeituras (emissão automática de NFS-e municipal) nesta versão do produto. |

### 1.4 Diagrama de Contexto do Sistema

```mermaid
flowchart LR
    Rec["Recepcionista"] --> VetSys["VetSys SaaS (API Python + Web Tailwind)"]
    Vet["Médico Veterinário"] --> VetSys
    Ges["Gestor / Admin Clínica"] --> VetSys
    Tut["Tutor (Cliente Final)"] -.->|Recebe Lembretes / NPS| VetSys

    VetSys --> DB[("PostgreSQL / SQLite (MVP)")]
    VetSys --> Storage[("Object Storage S3 / Uploads")]
    VetSys --> WA["API WhatsApp Business (Primário)"]
    VetSys -.->|Fallback R2| Mail["Gateway E-mail SMTP/SendGrid"]
    VetSys --> Pay["Gateway de Pagamentos / Assinaturas"]
```

### 1.5 Premissas, Restrições e Dependências
- **Premissa 1:** As clínicas clientes possuem acesso mínimo à internet banda larga ou 4G/5G nos consultórios e recepção.
- **Premissa 2:** A transição do papel para o digital ocorre com resistência inicial de parte da equipe clínica (**Risco R1 — Crítico**), exigindo interface enxuta, onboarding guiado e modo híbrido (**CR-01**).
- **Restrição 1 (Orçamentária e de Equipe):** Desenvolvimento conduzido pela equipe planejada de 6 profissionais (`15 canais de comunicação`), evitando contratações emergenciais que acionem a Lei de Brooks.
- **Restrição 2 (Regulatória):** Conformidade obrigatória com a **LGPD (Lei nº 13.709/2018)** para dados pessoais dos tutores e normas sanitárias/CRMV para prontuários e receitas controladas.
- **Dependência Externa Crítica:** Disponibilidade da API de terceiros para envio de WhatsApp (**Risco R2**), mitigada obrigatoriamente por arquitetura desacoplada (*Adapter*) com contingência automática por e-mail.

### 1.6 Glossário e Convenções
- **PEP:** Prontuário Eletrônico do Paciente (pet).
- **FEFO:** *First Expired, First Out* — prioridade de consumo para lotes com validade mais próxima.
- **RBAC:** *Role-Based Access Control* — controle de acesso baseado em papéis.
- **MoSCoW:** Classificação de prioridade: `Must` (obrigatório), `Should` (importante), `Could` (desejável), `Won't` (fora desta fase).
- **DoD:** *Definition of Done* — critério formal de pronto incluindo testes automatizados (ciclo PDCA).

---

## 2. Perfis de Usuários, Personas e Matriz RBAC

| Papel (`papel_usuario`) | Perfil / Objetivo Principal | Escopo de Acesso |
| :--- | :--- | :--- |
| **`super_admin`** | Operação da TechVet Solutions | Gestão de planos SaaS, provisionamento de clínicas e faturamento recorrente. |
| **`admin_clinica`** | Sócio / Diretor da Clínica | Administração completa do tenant, usuários, assinatura, LGPD, importação CR-01 e financeiro. |
| **`gestor`** | Gerente Administrativo | Dashboard de KPIs, estoque, fornecedores, NPS, relatórios financeiros e auditoria. |
| **`veterinario`** | Médico Veterinário (CRMV) | Agenda própria/clínica, PEP, prescrições, carteira de vacinas, exames e internação. |
| **`recepcionista`** | Atendimento e Balcão | Cadastro de tutores/pets, agenda inteligente, fila de espera, onboarding e faturamento de balcão. |
| **`auxiliar_vet`** | Enfermagem / Auxiliar | Registro de sinais vitais, evoluções de internação, baixa de insumos e apoio ao PEP. |
| **`financeiro`** | Controle de Caixa | Faturas de atendimento, recebimentos, estornos e conciliação de pagamentos. |
| **Tutor *(Ator Externo)*** | Cliente final da clínica | Recebe lembretes 7d/1d (WhatsApp/E-mail), gerencia opt-in LGPD e responde pesquisa NPS. |

### Matriz de Permissões (RBAC Simplificada)

| Módulo | `admin_clinica` | `gestor` | `veterinario` | `recepcionista` | `auxiliar_vet` | `financeiro` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Usuários & Configurações | CRUD | R | — | — | — | — |
| Tutores & Pets (LGPD) | CRUD | R | R/U | CRUD | R | R |
| Agenda & Fila de Espera | CRUD | R | R/U | CRUD | R | — |
| PEP, Vacinas & Exames | R | R | CRUD | — | C/R | — |
| Prescrição / Assinatura Clínica | — | — | CRUD | — | — | — |
| Internação & Evoluções | R | R | CRUD | R | C/R | — |
| Estoque & Lotes FEFO | CRUD | CRUD | R/Baixa | R/Baixa | R/Baixa | R |
| Financeiro da Clínica | CRUD | R | — | C/R | — | CRUD |
| Lembretes & NPS | CRUD | CRUD | R | R/Disparo | — | — |
| Importação CSV (CR-01) | CRUD | CRUD | — | — | — | — |
| Logs de Auditoria LGPD | R | R | — | — | — | — |

*(Legenda: `C` = Criar, `R` = Ler, `U` = Atualizar, `D` = Excluir/Inativar)*

---

## 3. Requisitos Funcionais (RF01 a RF42)

> **Nota de Compatibilidade:** Os códigos `RF01`, `RF02` e `RF03` preservam exatamente a numeração definida no Incremento 1 e no MVP implementado. Os códigos `RF04` a `RF42` expandem a especificação para o sistema completo em produção.

### 3.1 Módulo 1 — SaaS Multi-Tenant, Autenticação, RBAC e Auditoria LGPD

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF04** | **Isolamento Multi-Tenant:** O sistema deve segregar logicamente todos os dados operacionais por `clinica_id`, impedindo vazamento de dados entre clínicas. | Must | R1/R2 | `clinicas`, todas as tabelas de negócio | Nenhuma consulta autenticada de um tenant retorna registros de outro `clinica_id`; tentativas diretas por ID de outro tenant retornam HTTP `403`/`404`. |
| **RF05** | **Autenticação Segura e RBAC:** O sistema deve autenticar usuários por e-mail/senha com hash seguro, suporte opcional a MFA e autorização estrita por papel (`papel_usuario`). | Must | R2 | `usuarios` | Senhas armazenadas com Argon2/bcrypt; bloqueio de rotas não autorizadas com HTTP `403`; registro de `ultimo_acesso_em`. |
| **RF06** | **Gestão de Planos e Assinaturas SaaS:** O sistema deve gerenciar planos comerciais (limites de usuários, pets e lembretes/mês) e faturas recorrentes das clínicas assinantes. | Should | R4 | `planos_saas`, `clinicas`, `assinaturas_faturas` | Bloqueio controlado ou alerta ao atingir limite do plano; geração mensal única por `(clinica_id, competencia)`. |
| **RF07** | **Trilha de Auditoria LGPD:** O sistema deve registrar automaticamente eventos de criação, leitura sensível, alteração, exclusão e exportação de dados de tutores e prontuários. | Must | R2 | `auditoria_logs` | Log imutável contendo `usuario_id`, `entidade`, `entidade_id`, `acao`, `ip_origem`, `diff_json` e timestamp. |
| **RF08** | **Onboarding Assistido Interativo (Mitigação R1):** O sistema deve exibir um checklist guiado para novos usuários (cadastrar tutor/pet → agendar consulta → registrar prontuário) medindo taxa e tempo de conclusão. | Must | R1 | `onboarding_progresso` | Passos atualizados automaticamente ao concluir cada ação ou via marcação manual; progresso percentual exibido no Dashboard (meta ≥ 95%). |

### 3.2 Módulo 2 — CRM Clínico: Tutores, Consentimento LGPD e Pacientes (Pets)

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF01** | **Cadastro de Tutores e Pacientes (1:N):** O sistema deve permitir o cadastro de Tutores relacionando múltiplos Pacientes (Pets) a um único tutor. | Must | R1 | `tutores`, `pets` | Um tutor pode ter 0, 1 ou N pets vinculados; e-mail único por clínica; exclusão lógica/consistente preservando integridade referencial. |
| **RF09** | **Busca Unificada em Tempo Real:** O sistema deve permitir pesquisar tutores e pets em campo único por nome do tutor, telefone, e-mail, CPF ou nome do pet. | Must | R1 | `tutores`, `pets` | Pesquisa case-insensitive retorna resultados consolidados (tutor + lista de pets) em menos de 200ms. |
| **RF10** | **Gestão Versionada de Consentimento LGPD:** O sistema deve registrar o consentimento explícito do tutor para tratamento de dados e envio de lembretes, mantendo histórico de versões, aceites e revogações. | Must | R1/R2 | `tutores`, `termos_consentimento_lgpd` | Alteração de consentimento grava timestamp e canal de evidência; revogação bloqueia imediatamente disparos futuros de lembretes (`BLOQUEADO_LGPD`). |
| **RF11** | **Proteção e Mascaramento de Dados Pessoais:** O sistema deve cifrar o CPF em repouso (`cpf_cifrado`) e exibi-lo mascarado (`***.XXX.XXX-**`) em listagens e telas comuns. | Must | R1/R2 | `tutores` | CPF nunca aparece em texto claro em logs, URLs ou respostas de listagem padrão. |
| **RF12** | **Perfil Clínico Completo do Pet:** O sistema deve registrar espécie, raça, sexo, castração, microchip, data de nascimento, peso atual, alergias, condições crônicas e eventual data de óbito. | Must | R1/R2 | `pets` | Alergias ficam destacadas visualmente no cabeçalho do prontuário; registro de óbito encerra disparos automáticos de lembretes futuros para o pet. |

### 3.3 Módulo 3 — Agenda, Recepção Inteligente e Corpo Clínico

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF02** | **Calendário Visual Interativo por Cores:** O sistema deve apresentar um calendário visual com visões diária, semanal e mensal, diferenciação por cores (consulta, cirurgia, retorno, vacinação, exame), marcação, reagendamento (arrastar e soltar) e cancelamento. | Must | R1 | `agendamentos`, `pets`, `veterinarios` | Cores distintas por tipo de atendimento; drag-and-drop funcional na visão semanal; cancelamento registra status sem apagar histórico. |
| **RF13** | **Bloqueio Obrigatório de Choque de Horários:** O sistema deve impedir agendamentos ou reagendamentos com sobreposição de horário para o mesmo veterinário ou mesma sala física. | Must | R1/R3 | `agendamentos`, `salas_consultorios` | Qualquer sobreposição de intervalo `[inicio, fim)` para o mesmo veterinário ativo (exceto cancelados) retorna HTTP `409 Conflict` com mensagem indicando o conflito. |
| **RF14** | **Gestão do Corpo Clínico e Disponibilidade:** O sistema deve cadastrar médicos veterinários (CRMV, UF, especialidade, cor de agenda) e sua grade semanal de horários de atendimento. | Must | R1/R3 | `veterinarios`, `horarios_disponibilidade` | CRMV único por clínica/UF; bloqueio de agenda fora da disponibilidade quando grade estiver configurada. |
| **RF15** | **Gestão de Salas e Consultórios:** O sistema deve permitir cadastrar recursos físicos (consultórios, centro cirúrgico, sala de vacina) e vinculá-los aos agendamentos. | Should | R3 | `salas_consultorios`, `agendamentos` | Previne reserva dupla da sala cirúrgica no mesmo horário. |
| **RF16** | **Fila de Espera Inteligente:** O sistema deve manter uma fila de espera priorizada para pacientes aguardando encaixe, alertando a recepção sempre que um agendamento for cancelado. | Should | R2 | `fila_espera`, `agendamentos` | Ao cancelar um horário, o sistema destaca candidatos compatíveis na fila de espera e permite conversão em agendamento com 1 clique. |
| **RF17** | **Telemetria de Agilidade na Recepção:** O sistema deve registrar o tempo decorrido na criação de agendamentos (`tempo_cadastro_seg`) para monitorar a meta ISO/IEC 25010 de `< 45 segundos`. | Must | R1 | `agendamentos` | Métrica consolidada no Dashboard de KPIs comparando média real vs. meta de 45s. |

### 3.4 Módulo 4 — Prontuário Eletrônico do Paciente (PEP), Vacinação, Exames e Internação

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF18** | **Registro Clínico Enxuto (Mitigação R1):** O sistema deve permitir registrar atendimentos no PEP exigindo apenas os campos essenciais (`queixa_motivo` e `conduta_prescricao`), mantendo anamnese, diagnóstico e sinais vitais opcionais para agilidade durante a consulta. | Must | R1 | `prontuarios` | Formulário salvo em menos de 30s; atualização automática de `pets.peso_atual_kg` quando peso é informado na consulta. |
| **RF19** | **Linha do Tempo Clínica Cronológica:** O sistema deve exibir todo o histórico do pet (consultas, diagnósticos, prescrições, vacinas e exames) em ordem cronológica reversa. | Must | R1 | `prontuarios`, `exames_anexos`, `carteira_vacinas` | Veterinário visualiza histórico completo em uma única tela responsiva (incluindo tablets em consultório). |
| **RF20** | **Modo Transição Híbrida (CR-01):** O sistema deve permitir referenciar fichas físicas anteriores (`ficha_legada_ref`) e anexar digitalizações de prontuários de papel durante os primeiros 30 dias de implantação. | Must | R1 | `prontuarios`, `clinicas` | Tag visual de ficha legada exibida na linha do tempo clínica quando preenchida. |
| **RF21** | **Receituário Digital Estruturado:** O sistema deve permitir emitir prescrições vinculadas ao prontuário com itens (medicamento, dosagem, via, frequência, duração) e tipo de receituário (simples, controle especial, antimicrobiano). | Should | R3 | `prescricoes`, `prescricao_itens` | Geração de visualização imprimível/PDF contendo nome e CRMV do veterinário responsável. |
| **RF22** | **Carteira Digital de Vacinação Integrada:** O sistema deve registrar vacinas aplicadas (nome, dose, data de aplicação, próxima dose e lote utilizado) alimentando automaticamente o motor de lembretes RF03. | Must | R1/R2 | `carteira_vacinas`, `estoque_lotes` | Registro de `proxima_dose_em` torna o pet elegível automaticamente às janelas de lembrete de 7 dias e 1 dia. |
| **RF23** | **Solicitação e Acompanhamento de Exames:** O sistema deve permitir solicitar exames laboratoriais/imagem, acompanhar status (`solicitado` → `coletado` → `em_analise` → `laudado`) e registrar resumo do laudo. | Should | R3 | `exames_solicitacoes` | Filtros por exames pendentes de laudo por paciente ou clínica. |
| **RF24** | **Anexo Seguro de Fotos e Documentos de Exames (US02):** O sistema deve permitir anexar imagens (`PNG/JPG/WEBP`) e `PDF` diretamente ao prontuário, validando extensão, tamanho máximo (5 MB) e integridade (`SHA-256`). | Must | R1 | `exames_anexos` | Bloqueio de extensões executáveis/não permitidas com HTTP `400`; visualização direta na linha do tempo do pet para comparação evolutiva. |
| **RF25** | **Gestão de Internação e Evoluções:** O sistema deve controlar admissão em leito/baia, registro periódico de evoluções (sinais vitais, alimentação, medicações) e alta clínica. | Could | R4 | `internacoes`, `evolucoes_internacao` | Mapa de ocupação de baias ativas e histórico de evoluções por horário e responsável. |

### 3.5 Módulo 5 — Gestão de Estoque, Lotes FEFO e Fornecedores

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF26** | **Catálogo de Produtos/Insumos e Fornecedores:** O sistema deve cadastrar medicamentos, vacinas e insumos (SKU, categoria, princípio ativo, uso controlado, estoque mínimo, custo/venda) e seus fornecedores. | Must | R1/R3 | `produtos_insumos`, `fornecedores` | SKU único por clínica; flag de medicamento controlado destacada nas telas. |
| **RF27** | **Controle de Estoque por Lote e Validade (FEFO):** O sistema deve controlar saldos por lote com data de validade, ordenando automaticamente por vencimento mais próximo (*First Expired, First Out*). | Must | R1 | `estoque_lotes` | Listagem ordenada por `data_validade ASC`; identificação clara de dias restantes para o vencimento. |
| **RF28** | **Alertas Automáticos de Validade e Reposição:** O sistema deve classificar e destacar automaticamente itens `VENCIDO` (< 0 dias), `VENCIMENTO_PROXIMO` (≤ 30 dias), `ESTOQUE_BAIXO` (saldo ≤ mínimo) e `ESGOTADO` (saldo = 0). | Must | R1 | `estoque_lotes` | Badges visuais por severidade (crítico/alerta/normal) e totalizadores refletidos em tempo real no Dashboard de KPIs. |
| **RF29** | **Movimentações Auditadas sem Saldo Negativo:** O sistema deve registrar entradas, saídas clínicas, vendas, perdas por vencimento e ajustes, gravando saldo anterior/posterior e impedindo saldo negativo. | Must | R1 | `estoque_movimentacoes`, `estoque_lotes` | Tentativa de saída superior ao saldo disponível retorna HTTP `400` sem alterar o estoque. |
| **RF30** | **Baixa Automática Integrada ao Atendimento:** Ao aplicar uma vacina ou consumir insumo em prontuário, o sistema deve permitir dar baixa direta no lote correspondente. | Should | R2/R3 | `estoque_movimentacoes`, `prontuarios`, `carteira_vacinas` | Movimentação registra o `prontuario_id` de origem garantindo rastreabilidade clínica e financeira. |

### 3.6 Módulo 6 — Financeiro da Clínica e Faturamento

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF31** | **Tabela de Serviços e Preços:** O sistema deve manter catálogo de consultas, cirurgias, exames, vacinas e diárias com preço padrão por clínica. | Should | R3 | `servicos_tabela` | Código de serviço único por clínica; reutilização rápida na composição de faturas. |
| **RF32** | **Faturamento de Atendimentos:** O sistema deve gerar faturas vinculadas ao tutor e ao agendamento/internação somando serviços e produtos consumidos, com suporte a descontos. | Should | R3 | `atendimentos_faturas`, `fatura_itens` | Cálculo automático de `subtotal` e `valor_total`; status atualizado automaticamente conforme pagamentos recebidos. |
| **RF33** | **Registro de Pagamentos Múltiplos:** O sistema deve registrar recebimentos via PIX, cartão de crédito/débito, dinheiro, boleto ou plano pet, suportando pagamento parcial e estorno. | Should | R3 | `pagamentos`, `atendimentos_faturas` | Fatura muda para `pago` somente quando a soma dos pagamentos quitados igualar `valor_total`. |
| **RF34** | **Indicadores de Receita e Inadimplência:** O sistema deve consolidar faturamento por período, ticket médio e contas pendentes por tutor. | Could | R3 | `atendimentos_faturas`, `pagamentos` | Relatório filtrável por competência e forma de pagamento. |

### 3.7 Módulo 7 — Automação de Lembretes, Contingência R2 e NPS

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF03** | **Disparo Automático de Lembretes (7 dias e 1 dia):** O sistema deve identificar e disparar automaticamente lembretes de vacinas e consultas **7 dias** e **1 dia** antes do vencimento/horário via WhatsApp e E-mail. | Must | R1 | `regras_lembrete`, `lembretes_enviados`, `carteira_vacinas`, `agendamentos` | Motor seleciona exclusivamente eventos com `delta ∈ {1, 7}` dias e renderiza mensagem personalizada com nome do tutor, pet e data. |
| **RF35** | **Idempotência e Proteção Anti-Spam:** O sistema deve garantir que nenhum lembrete seja enviado em duplicidade para o mesmo evento e janela de antecedência. | Must | R1 | `lembretes_enviados` | Restrição `UNIQUE` (`idempotency_key` / `(tipo_evento, referencia_id, janela_dias)`); reexecuções no mesmo dia contabilizam duplicados ignorados (`0` envios repetidos). |
| **RF36** | **Bloqueio LGPD no Motor de Mensageria:** O sistema deve verificar `consentimento_lgpd = true` e `opt_out_lembretes = false` antes de qualquer disparo externo. | Must | R1 | `tutores`, `lembretes_enviados` | Tutores sem consentimento ativo têm disparo bloqueado e auditado com status `BLOQUEADO_LGPD`. |
| **RF37** | **Contingência Automática / Padrão Adapter (Mitigação R2):** Caso o provedor primário (WhatsApp API) falhe ou fique indisponível, o sistema deve acionar automaticamente o provedor de fallback (E-mail) e registrar o incidente. | Must | R1 | `provedores_mensageria`, `lembretes_enviados` | Falha no adaptador WhatsApp resulta em entrega via E-mail registrada com status `FALLBACK_EMAIL`, sem perda da notificação. |
| **RF38** | **Pesquisa de Satisfação Pós-Consulta (NPS — BSC):** O sistema deve coletar avaliações NPS (nota de 0 a 10 + comentário) vinculadas a atendimentos concluídos e calcular o índice NPS da clínica. | Should | R2 | `pesquisas_nps`, `agendamentos` | Apenas 1 resposta por agendamento concluído; cálculo automático `% Promotores (9-10) - % Detratores (0-6)`. |

### 3.8 Módulo 8 — Migração Assistida (`CR-01`) e Monitoramento Gerencial

| ID | Requisito Funcional | Pri. | Rel. | Entidades ER | Critérios de Aceitação Verificáveis |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **RF39** | **Download de Modelo CSV Padronizado (CR-01):** O sistema deve disponibilizar arquivo modelo `.csv` com cabeçalhos e exemplos para migração de tutores, pets e histórico básico de prontuários legados. | Must | R1 | — | Endpoint retorna arquivo UTF-8 válido pronto para preenchimento em Excel/Google Sheets. |
| **RF40** | **Validação Prévia (Preview) Linha a Linha (CR-01):** Antes de gravar qualquer dado, o sistema deve validar o CSV informando exatamente quais linhas são válidas e quais possuem erros de formato/campos obrigatórios. | Must | R1 | `importacoes_lotes`, `importacoes_erros_linha` | Preview não realiza nenhuma escrita nas tabelas de negócio; retorna lista detalhada de linha e motivos de erro. |
| **RF41** | **Importação Transacional Atômica com Rollback (Mitigação R3):** Ao confirmar a importação, o sistema deve gravar tutores, pets e prontuários em transação única; havendo qualquer erro crítico, deve executar **rollback completo** e auditar o lote. | Must | R1 | `importacoes_lotes`, `tutores`, `pets`, `prontuarios` | Se 1 linha falhar, 0 registros parciais são persistidos; log registra status `ROLLBACK` ou `CONCLUIDA`. |
| **RF42** | **Dashboard de KPIs e Monitoramento de Saúde:** O sistema deve disponibilizar painel em tempo real com indicadores operacionais, métricas ISO 25010, alertas de estoque, efetividade de lembretes, onboarding e endpoint `/health`. | Must | R1 | `kpis`, `/health` | `/health` valida conectividade ativa com o banco e retorna latência em ms + alvo SLA `99,9%`. |

---

## 4. Regras de Negócio (RN01 a RN15)

| ID | Regra de Negócio | Requisitos Associados |
| :--- | :--- | :--- |
| **RN01** | **Unicidade de Horário por Veterinário e Sala:** Um mesmo veterinário (ou mesma sala cirúrgica/consultório) não pode possuir dois agendamentos ativos cujos intervalos `[data_hora_inicio, data_hora_fim)` se sobreponham. Agendamentos `cancelado` liberam imediatamente o horário. | RF02, RF13, RF15 |
| **RN02** | **Consentimento LGPD Obrigatório para Comunicações:** Nenhum lembrete de vacina, consulta ou pesquisa NPS pode ser enviado a um tutor cujo `consentimento_lgpd` seja falso ou `opt_out_lembretes` seja verdadeiro. | RF10, RF36 |
| **RN03** | **Idempotência de Lembretes:** Para uma mesma combinação de `(tipo_evento, referencia_id, janela_dias)`, o sistema só pode efetuar no máximo 1 envio bem-sucedido. | RF03, RF35 |
| **RN04** | **Failover Obrigatório (Risco R2):** Se o disparo via canal primário (`whatsapp`) retornar erro técnico ou timeout, o motor deve tentar o canal secundário (`email`) na mesma execução antes de marcar falha definitiva. | RF37 |
| **RN05** | **Integridade de Saldo de Estoque:** O saldo de um lote (`quantidade_atual`) nunca pode ser negativo (`>= 0`); toda alteração de quantidade deve obrigatoriamente gerar um registro em `estoque_movimentacoes`. | RF29 |
| **RN06** | **Classificação Automática de Validade:** Um lote é classificado como `VENCIDO` quando `data_validade < hoje`, `VENCIMENTO_PROXIMO` quando `0 <= (data_validade - hoje) <= 30 dias` e `ESTOQUE_BAIXO` quando `quantidade_atual <= estoque_minimo`. | RF27, RF28 |
| **RN07** | **Atomicidade da Migração Legada (Risco R3 / CR-01):** Lotes CSV contendo qualquer linha com erro de validação não podem ser importados parcialmente — aplica-se política *all-or-nothing* com rollback preventivo. | RF40, RF41 |
| **RN08** | **Formulário Clínico Enxuto (Risco R1):** No módulo PEP, apenas `veterinario_id`, `queixa_motivo` e `conduta_prescricao` são obrigatórios para salvar um atendimento, prevenindo abandono do sistema durante consultas corridas. | RF18 |
| **RN09** | **Exclusividade de Assinatura Clínica:** Somente usuários vinculados a um registro ativo de `veterinarios` com CRMV válido podem assinar prontuários e emitir prescrições medicamentosas. | RF05, RF14, RF21 |
| **RN10** | **Restrição de Upload Seguro:** Anexos de exames aceitam exclusivamente extensões `.png`, `.jpg`, `.jpeg`, `.webp` e `.pdf` com tamanho máximo de 5 MB por arquivo e nome sanitizado (UUID) no servidor. | RF24 |
| **RN11** | **Isolamento Estrito de Tenant:** Todas as chaves de unicidade de negócio (e-mail de tutor, SKU de produto, CRMV) são compostas com `clinica_id`, garantindo autonomia entre clínicas no SaaS. | RF04, RF01, RF26 |
| **RN12** | **Suspensão de Lembretes em Caso de Óbito:** Ao registrar `obito_em` em um paciente (`pets`), o motor deve suprimir automaticamente quaisquer lembretes pendentes de vacina ou retorno daquele pet. | RF12, RF03 |
| **RN13** | **Fechamento Financeiro:** Uma fatura só atinge status `pago` quando a soma dos pagamentos não estornados for maior ou igual ao `valor_total`. | RF32, RF33 |
| **RN14** | **Retenção de Histórico Clínico:** Prontuários e exames não sofrem exclusão física (`hard delete`), garantindo rastreabilidade médico-veterinária e auditoria legal. | RF07, RF19 |
| **RN15** | **Definition of Done (Ciclo PDCA):** Nenhuma funcionalidade entra em produção sem testes unitários/integração automatizados cobrindo suas regras críticas de negócio. | RNF18, RNF19 |

---

## 5. Requisitos Não Funcionais — ISO/IEC 25010:2023 (RNF01 a RNF24)

> **Nota:** `RNF01` e `RNF02` mantêm a numeração exata definida no Incremento 1.

### 5.1 Confiabilidade e Disponibilidade
- **RNF01 (Disponibilidade — Inc. 1 & 2):** O sistema SaaS deve operar em ambiente de nuvem garantindo disponibilidade mínima de **99,9% ao mês** em horário comercial (downtime máximo planejado/não planejado ≤ 43 minutos/mês), monitorada via endpoint `/health`.
- **RNF03 (Recuperação de Desastres):** Backups automáticos diários do banco de dados com **RPO ≤ 15 minutos** (via WAL/Point-in-Time Recovery em PostgreSQL) e **RTO ≤ 1 hora**.
- **RNF04 (Tolerância a Falhas Externas):** Indisponibilidade de APIs externas (WhatsApp ou gateway de pagamento) não deve derrubar nem travar as operações locais de agenda e prontuário.

### 5.2 Capacidade de Interação (Usabilidade e Acessibilidade)
- **RNF02 (Responsividade Mobile First — Inc. 1):** A interface web construída em **Tailwind CSS** deve ser totalmente responsiva (*Mobile First*), garantindo operação fluida em desktops (recepção), tablets e smartphones (consultórios), sem rolagem horizontal quebrada.
- **RNF05 (Eficiência de Agendamento — ISO 25010 Inc. 2):** Uma recepcionista deve conseguir concluir o agendamento completo de uma consulta em **menos de 45 segundos**.
- **RNF06 (Taxa de Sucesso no Onboarding — ISO 25010 Inc. 2):** Novos usuários da clínica devem atingir **≥ 95% de taxa de sucesso** nas tarefas iniciais de onboarding sem suporte técnico presencial.
- **RNF07 (Acessibilidade):** Contraste de cores, navegação por teclado, labels semânticos e feedbacks visuais claros seguindo diretrizes **WCAG 2.1 Nível AA**.
- **RNF08 (Idioma e Localização):** Toda a interface, mensagens de erro, datas e valores monetários devem seguir o padrão **Português do Brasil (`pt-BR`)**, moeda `BRL (R$)` e fuso horário configurável por clínica.

### 5.3 Segurança e Privacidade (LGPD)
- **RNF09 (Zero Vulnerabilidades Críticas — ISO 25010 Inc. 2):** O sistema deve manter **0 (zero) vulnerabilidades críticas** abertas em auditorias de dependências (`npm audit` / `pip-audit`) e revisões OWASP Top 10.
- **RNF10 (Criptografia em Trânsito e Repouso):** Todo tráfego HTTP deve operar exclusivamente sobre **TLS 1.3 (HTTPS)** em produção; senhas devem usar **Argon2id/bcrypt** e dados sensíveis como CPF devem ser cifrados com **AES-256**.
- **RNF11 (Prevenção de Injeção e XSS):** Todas as consultas SQL devem ser **100% parametrizadas** (proibição de concatenação de strings em SQL) e todas as saídas renderizadas devem sofrer sanitização contra XSS/CSRF.
- **RNF12 (Privacidade by Design — LGPD):** Suporte aos direitos do titular (acesso, retificação, revogação de consentimento e anonimização de dados não sujeitos a guarda legal veterinária) com log imutável em `auditoria_logs`.
- **RNF13 (Rate Limiting e Proteção de Upload):** Limitação de requisições em endpoints de login/disparo e validação rigorosa de MIME/extensão/tamanho em uploads de exames.

### 5.4 Eficiência de Desempenho
- **RNF14 (Latência de API):** 95% das requisições REST de leitura (`p95`) devem responder em **≤ 300 ms** e buscas de tutores/pets em **≤ 200 ms** sob carga nominal.
- **RNF15 (Carregamento Inicial Web):** First Contentful Paint (FCP) da aplicação Tailwind ≤ **1,5 segundo** em conexão 4G padrão, com bundle otimizado (gzip < 150 kB no núcleo).
- **RNF16 (Escalabilidade de Banco de Dados):** Suporte ao crescimento de até **500 clínicas ativas** e **500.000 prontuários** no cluster PostgreSQL utilizando índices compostos por `clinica_id` e particionamento temporal em `auditoria_logs`, `lembretes_enviados` e `estoque_movimentacoes`.

### 5.5 Compatibilidade e Interoperabilidade
- **RNF17 (Padrão de API):** APIs RESTful em JSON UTF-8 seguindo semântica HTTP padronizada (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `503`), prontas para futura documentação OpenAPI/Swagger.
- **RNF18 (Desacoplamento de Provedores):** Serviços externos (mensageria, storage, pagamentos) devem ser encapsulados via padrão **Adapter**, permitindo troca de fornecedor sem impactar a camada de domínio.

### 5.6 Manutenibilidade, Testabilidade e Portabilidade
- **RNF19 (Cobertura de Testes — PDCA / DoD):** Suíte automatizada `pytest` cobrindo **100% das regras críticas** (choque de horário, lembretes 7d/1d, fallback R2, LGPD, saldo de estoque e rollback CR-01) e cobertura global alvo ≥ **80%** na camada de serviços.
- **RNF20 (Arquitetura em Camadas):** Separação clara entre `routes` (transporte HTTP), `services` (regras de negócio) e `db` (persistência/migrations).
- **RNF21 (Migrations Versionadas):** Evolução de schema exclusivamente por scripts versionados e reproduzíveis (SQLite no MVP → Alembic/PostgreSQL em produção).
- **RNF22 (Portabilidade Cloud):** Aplicação stateless empacotável em contêineres (Docker) com configuração externalizada por variáveis de ambiente (12-Factor App), compatível com AWS, GCP ou Azure.
- **RNF23 (Observabilidade):** Logs estruturados em JSON com correlação de requisição, métricas de latência e alertas automáticos caso `/health` falhe por > 60 segundos.
- **RNF24 (Compatibilidade de Navegadores):** Suporte completo às duas últimas versões estáveis de Google Chrome, Mozilla Firefox, Microsoft Edge e Safari (Desktop e Mobile).

---

## 6. Product Backlog, Histórias de Usuário e Critérios BDD

### 6.1 Catálogo Priorizado de Histórias de Usuário (Planning Poker — Fibonacci)

| ID | Épico / Módulo | História de Usuário | Story Points | Prioridade | Issue |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **US01** | CRM Clínico | *Como recepcionista, quero cadastrar tutores com consentimento LGPD e vincular múltiplos pets a um único tutor, para centralizar o histórico com segurança.* | 5 | Must | `#53` |
| **US02** | Agenda Inteligente | *Como recepcionista, quero visualizar o calendário com marcações por cores (consulta, cirurgia, retorno) e reagendar sem sobreposição de horários, para gerenciar a sala de espera em < 45s.* | 8 | Must | `#54` |
| **US03** | Prontuário (PEP) | *Como médico veterinário, quero registrar atendimentos em formulário enxuto e anexar fotos/PDFs de exames diretamente no prontuário do pet, para acompanhar a evolução clínica sem atrasar a consulta.* | 8 | Must | `#55` |
| **US04** | Estoque FEFO | *Como gestor da clínica, quero controlar medicamentos por lote e validade recebendo alertas automáticos, para zerar perdas por vencimento.* | 5 | Must | `#56` |
| **US05** | Lembretes & Retenção | *Como tutor, quero receber lembretes precisos de vacinas e consultas 7 dias e 1 dia antes (sem spam e respeitando LGPD), para manter a saúde preventiva do meu pet em dia.* | 8 | Must | `#57` |
| **US06** | Monitoramento & R1 | *Como gestor/recepcionista iniciante, quero acompanhar KPIs em tempo real e seguir um onboarding assistido de 3 passos, para adotar o sistema com confiança e monitorar o SLA de 99,9%.* | 5 | Must | `#58` |
| **US07** | Migração (CR-01) | *Como administrador da clínica, quero importar planilhas CSV de fichas antigas com preview de erros e rollback automático, para migrar do papel para a nuvem sem perder nenhum histórico.* | 5 | Must | `#59` |
| **US08** | Financeiro & NPS | *Como gestor financeiro, quero fechar faturas dos atendimentos com múltiplos meios de pagamento e coletar NPS pós-consulta, para controlar o caixa e a satisfação dos tutores.* | 8 | Should | R2/R3 |
| **US09** | Internação | *Como médico veterinário, quero admitir pets em leitos e registrar evoluções periódicas com a equipe auxiliar, para acompanhar casos críticos em tempo real.* | 13 | Could | R4 |

### 6.2 Cenários de Aceitação em Formato BDD (Fluxos Críticos)

#### Cenário 1 — Bloqueio de Choque de Horário na Agenda (`RF02 / RF13 / RN01`)
```gherkin
Dado que a Dra. Mariana Costa já possui uma consulta agendada para o pet "Thor" às 15:00 com duração de 30 minutos
Quando a recepcionista tenta agendar o pet "Luna" com a mesma Dra. Mariana Costa às 15:15
Então o sistema deve rejeitar a operação com código HTTP 409 Conflict
E exibir mensagem informando o conflito com o agendamento existente de "Thor" às 15:00
E não gravar o agendamento sobreposto no banco de dados.
```

#### Cenário 2 — Failover do Motor de Lembretes e Bloqueio LGPD (`RF03 / RF35 / RF36 / RF37`)
```gherkin
Dado que existem lembretes elegíveis nas janelas de 7 dias e 1 dia para tutores com e sem consentimento LGPD
E que a API externa do WhatsApp apresenta indisponibilidade simulada (Risco R2)
Quando o motor de lembretes é executado
Então os tutores COM consentimento LGPD devem receber o lembrete pelo canal de contingência E-mail com status "FALLBACK_EMAIL"
E os tutores SEM consentimento LGPD devem ter o envio impedido com status "BLOQUEADO_LGPD"
E uma segunda execução no mesmo dia deve ignorar todos os eventos já processados (0 envios duplicados).
```

#### Cenário 3 — Migração Atômica com Rollback Preventivo (`CR-01 / RF40 / RF41 / RN07`)
```gherkin
Dado um arquivo CSV contendo 1 linha válida e 1 linha com e-mail inválido
Quando o administrador executa a validação de preview
Então o sistema deve apontar exatamente a linha com erro sem gravar nenhum dado
E se o administrador tentar confirmar o lote com erro
Então o sistema deve abortar a operação com HTTP 400, executar ROLLBACK completo (0 registros gravados)
E registrar o evento de auditoria com status "ROLLBACK" em importacoes_lotes.
```

---

## 7. Requisitos de Interfaces Externas e Integrações

### 7.1 Interface de Usuário (UI/UX)
- **Base Tecnológica:** React + Tailwind CSS (Mobile First), ícones vetoriais (`Lucide`), tipografia legível (`Inter/System UI`).
- **Diretrizes Anti-Rejeição (Mitigação R1):**
  - Menu lateral colapsável em mobile com no máximo 7 entradas primárias.
  - Cores semânticas padronizadas na agenda (`Azul = Consulta`, `Vermelho = Cirurgia`, `Verde = Retorno`) e no estoque (`Vermelho = Crítico/Vencido`, `Âmbar = Atenção`, `Verde = OK`).
  - Feedback imediato (banners/toasts claros) para confirmações e erros de validação (`400`/`409`).

### 7.2 Contratos Principais de API REST (Back-end Python)

| Grupo | Método & Rota | Finalidade | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| Saúde | `GET /health` | Status da API, BD e latência (SLA 99,9%) | `200`, `503` |
| CRM (US01) | `GET/POST /api/tutores`, `PUT /api/tutores/:id`, `GET/POST /api/pets` | CRUD 1:N, busca em tempo real e LGPD | `200`, `201`, `400`, `404` |
| Agenda (US02) | `GET /api/veterinarios`, `GET/POST /api/agendamentos`, `PUT /api/agendamentos/:id` | Agenda diária/semanal/mensal e bloqueio choque | `200`, `201`, `400`, `409` |
| PEP (US03) | `GET/POST /api/pets/:id/prontuarios`, `POST /api/prontuarios/:id/exames` | Histórico clínico, vacinas e upload multipart | `200`, `201`, `400`, `404` |
| Estoque (US04) | `GET/POST /api/estoque`, `POST /api/estoque/:id/movimentacoes` | Lotes, alertas automáticos e entrada/saída | `200`, `201`, `400`, `404` |
| Lembretes (US05) | `GET /api/lembretes`, `POST /api/lembretes/disparar` | Fila 7d/1d, disparo idempotente e fallback R2 | `200` |
| KPIs (#58) | `GET /api/kpis`, `PUT /api/onboarding/:codigo` | Indicadores ISO 25010, EVM e onboarding | `200`, `404` |
| CR-01 (#59) | `GET /api/importacao/modelo`, `POST /api/importacao/preview`, `POST /api/importacao/confirmar`, `GET /api/importacao/historico` | Template CSV, preview e importação atômica | `200`, `201`, `400` |

### 7.3 Integrações Externas (Arquitetura Adapter)
1. **WhatsApp Business Cloud API (Meta / Twilio):** Canal primário para lembretes 7d/1d; timeout máximo de 5s antes de acionar fallback.
2. **Provedor de E-mail Transacional (SendGrid / AWS SES / SMTP):** Canal secundário de contingência (Risco R2) e envio de faturas/NPS.
3. **Armazenamento de Objetos (AWS S3 / GCP Cloud Storage — Local no MVP):** Persistência isolada de exames anexados com validação de hash `SHA-256`.

---

## 8. Matriz de Rastreabilidade de Requisitos (RTM)

| Requisito | EAP | Entidades ER Principais | Risco / Mudança | Issue GitHub | Validação / Teste | Release |
| :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| `RF01, RF09–RF12` | 1.3 | `tutores`, `pets`, `termos_consentimento_lgpd` | R4 (LGPD) | `#53` | `test_us01_tutores_pets_lgpd_and_search` | R1 / R2 |
| `RF02, RF13–RF17` | 1.3 | `agendamentos`, `veterinarios`, `salas_consultorios`, `fila_espera` | R1 (Usabilidade) | `#54` | `test_us02_agenda_prevents_schedule_conflict_409` | R1 / R2 / R3 |
| `RF18–RF25` | 1.4 | `prontuarios`, `exames_anexos`, `carteira_vacinas`, `prescricoes`, `internacoes` | R1 (Ishikawa), CR-01 | `#55` | `test_us03_pep_enxuto_and_exam_upload` | R1 / R3 / R4 |
| `RF26–RF30` | 1.5 | `produtos_insumos`, `estoque_lotes`, `estoque_movimentacoes`, `fornecedores` | Perda Financeira | `#56` | `test_us04_estoque_alertas_and_saldo_nao_negativo` | R1 / R3 |
| `RF03, RF35–RF38` | 1.5 | `lembretes_enviados`, `regras_lembrete`, `provedores_mensageria`, `pesquisas_nps` | R2 (WhatsApp), R4 (LGPD) | `#57` | `test_us05_lembretes_pdca_7d_1d_lgpd_idempotency_and_r2_fallback` | R1 / R2 |
| `RF08, RF42, RNF01` | 1.1 / 1.7 | `onboarding_progresso`, `/health` | R1 (Adoção), EVM | `#51`, `#58` | `test_healthcheck_rnf01`, `test_task58_kpis_and_onboarding_r1` | R1 |
| `RF39–RF41` | 1.7 | `importacoes_lotes`, `importacoes_erros_linha` | **CR-01**, R1, R3 | `#59` | `test_cr01_importacao_preview_rollback_and_commit` | R1 |
| `RF04–RF07` | 1.1 / 1.6 | `planos_saas`, `clinicas`, `usuarios`, `auditoria_logs`, `assinaturas_faturas` | R4 (LGPD), Escala | `#60` | Auditoria RBAC / Multi-tenant | R2 / R4 |
| `RF31–RF34` | — | `servicos_tabela`, `atendimentos_faturas`, `fatura_itens`, `pagamentos` | Receita Clínica | R3 | Testes Financeiros | R3 |
| `RNF02, RNF05–RNF24` | 1.2 / 1.6 | Toda a arquitetura (Python + Tailwind) | Qualidade ISO 25010 / PDCA | `#51`, `#60` | `pytest` (8/8) + `vite build` (0 erros) | R1–R4 |

---

## 9. Plano de Evolução Incremental por Releases (R1 a R4)

Alinhado à abordagem **Híbrida (Preditivo + Ágil)** e à escalabilidade do modelo ER (`docs/er-model/vetsys-er-completo.dbml`):

1. **Release 1 — MVP Funcional Validado *(Concluído no Repositório Local)*:**  
   Entrega dos requisitos críticos (`RF01–RF03`, `RF08–RF14`, `RF17–RF20`, `RF22`, `RF24`, `RF26–RF29`, `RF35–RF37`, `RF39–RF42`, `RNF01–RNF02`, `RNF05–RNF06`, `RNF09`, `RNF19`) em **Python (Flask + SQLite)** e **React + Tailwind CSS**, com 100% da suíte `pytest` passando.
2. **Release 2 — Produção Multi-Tenant, LGPD Avançada e Retenção:**  
   Migração para **PostgreSQL + Alembic**, ativação de autenticação RBAC/MFA (`RF04–RF05`), trilha `auditoria_logs` (`RF07`), versionamento formal de termos LGPD (`RF10`), fila de espera (`RF16`) e pesquisas NPS (`RF38`).
3. **Release 3 — Operação Clínica Completa e Financeiro:**  
   Gestão de salas/plantões (`RF14–RF15`), receituário digital (`RF21`), solicitações de exames (`RF23`), fornecedores e baixa integrada (`RF26`, `RF30`) e módulo financeiro completo (`RF31–RF34`).
4. **Release 4 — Escala Comercial SaaS e Internação:**  
   Billing recorrente de planos SaaS (`RF06`) e prontuário de internação com mapa de leitos e evoluções (`RF25`), além de particionamento temporal das tabelas de alto volume (`RNF16`).
