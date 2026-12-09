# Documentação de Design System e UX — VetSys

| Campo | Informação |
| :--- | :--- |
| **Código do Documento** | `UX-VETSYS-001` |
| **Versão** | `1.0 — Guia Prático sem Figma (Base Tailwind CSS v4)` |
| **Data** | `08/12/2026` |
| **Base Implementada** | `frontend/src/App.jsx`, `frontend/src/index.css` e `frontend/src/components/` |
| **Rastreabilidade** | `EAP 1.2 (UI/UX)`, `RNF02 (Mobile First)`, `RNF05 (< 45s)`, `RNF06 (Onboarding >= 95%)`, `Risco R1 (Ishikawa)` |

---

## 1. Filosofia de Design e Hábitos de Uso na Clínica

O design do **VetSys** não foi concebido apenas para estética, mas como **ferramenta direta de mitigação do Risco Crítico R1 (baixa adoção / tecnofobia)** identificado no Diagrama de Ishikawa do Incremento 2:

| Dor Real da Clínica (Ishikawa R1) | Decisão de UX/UI Adotada no VetSys |
| :--- | :--- |
| **Recepção barulhenta e caótica** (telefones, pets latindo, interrupções constantes) | Hierarquia visual limpa, cores semânticas imediatas na agenda (sem precisar ler textos longos) e formulário de agendamento em 1 linha concluível em **< 45 segundos**. |
| **Veterinários com aversão a formulários burocráticos** durante a consulta | **PEP Enxuto:** apenas 2 campos textuais obrigatórios (*Queixa/Motivo* e *Conduta*), com vacinas, diagnóstico e peso opcionais e acessíveis sem trocar de tela. |
| **Computadores antigos e uso em tablets no consultório** | Abordagem **Mobile First** (`RNF02`), interface leve em **Tailwind CSS** (~28 kB CSS, ~6 kB gzip) sem animações pesadas, botões com área de toque confortável (`py-2` / `py-2.5`). |
| **Medo da transição abrupta ("Big Bang") do papel** | **Onboarding Assistido de 3 passos** fixo no Dashboard + badge de **Modo Transição Híbrida (CR-01)** permitindo vincular código de ficha de papel e importar planilhas CSV com preview visual. |

---

## 2. Sistema de Cores (Identidade Clínica Editorial — Tailwind CSS v4)

### 2.1 Paleta Estrutural e de Marca
| Papel | Cor | Hex | Token / Classe Tailwind | Onde Usar |
| :--- | :--- | :---: | :--- | :--- |
| **Primária (Confiança Clínica)** | Azul Petróleo | `#0F4C5C` / `#0A3743` | `bg-[#0F4C5C]`, `--color-petrol` | Logo, item ativo no menu, CTAs principais e destaques clínicos. |
| **Acento Quente (Calor / Pets)** | Terracota | `#C86D3B` / `#A9572A` | `bg-[#C86D3B]`, `--color-terracotta` | Atalho global "Novo agendamento", alertas de atenção e detalhe da marca. |
| **Fundo Geral (Canvas)** | Papel Quente | `#F7F5F0` | `bg-[#F7F5F0]`, `--color-paper` | Fundo editorial de baixo brilho para conforto visual em turnos de 8h. |
| **Navegação Lateral** | Creme Claro | `#FAF8F4` | `bg-[#FAF8F4] border-[#E4DFD5]` | Sidebar clara estruturada (contraste suave com a área de trabalho). |
| **Superfície (Cards / Modais)** | Branco Puro | `#FFFFFF` | `bg-white border-[#E4DFD5]` | Cards, tabelas e modais de cadastro/edição sob demanda. |
| **Texto Principal / Secundário** | Grafite / Slate | `#1F2933` / `#616E7C` | `text-[#1F2933]`, `text-[#616E7C]` | Títulos, dados clínicos e metadados com alto contraste (WCAG AA). |

### 2.2 Cores Semânticas por Módulo e Estado
- **Agenda (`AgendaView`):**
  - **Consulta:** Azul Petróleo suave (`bg-[#E6F1F3] text-[#0F4C5C]` + borda `border-l-[#0F4C5C]`).
  - **Cirurgia:** Vinho Clínico (`bg-[#FCEAEA] text-[#9B2C2C]` + borda `border-l-[#9B2C2C]`).
  - **Retorno:** Verde Sálvia (`bg-[#E7F3EC] text-[#2D6A4F]` + borda `border-l-[#2D6A4F]`).
- **Farmácia e Estoque (`EstoqueView`):**
  - **Vencido:** `#FCEAEA` / `#9B2C2C` · **Vence em breve:** `#FBF0E9` / `#A9572A` · **Estoque baixo:** `#FEF3C7` / `#92400E` · **Regular:** `#E7F3EC` / `#2D6A4F`.
- **Lembretes & LGPD (`LembretesView`):**
  - **WhatsApp Enviado / LGPD OK:** Verde Sálvia (`#E7F3EC` / `#2D6A4F`) · **Fallback E-mail (R2):** Terracota suave (`#FBF0E9` / `#A9572A`) · **Bloqueado LGPD:** Vinho suave (`#FCEAEA` / `#9B2C2C`).

### 2.3 Padrões de Interação Adotados (Fluxo Real de Clínica)
- **Modais Sob Demanda (`Modal.jsx`):** Criação/edição de clientes, pets, horários, itens de estoque, extrato de movimentações e resumo imprimível de receita abrem em modais limpos, mantendo as telas principais focadas na operação.
- **Busca Global na Topbar:** Permite localizar qualquer pet ou tutor de qualquer tela e saltar com 1 clique para o **Prontuário** ou **Agendar**.
- **Fluxo Conectado Agenda → PEP:** Clicar em **Atender** inicia o atendimento (`em_atendimento`), abre o Prontuário com paciente/médico pré-selecionados e conclui a consulta automaticamente ao salvar.
- **Toasts Discretos:** Notificações temporárias no canto inferior direito (`4,2s`) em vez de faixas estáticas empurrando o conteúdo.

---

## 3. Tipografia, Espaçamento e Componentes Base

- **Família Tipográfica:** `'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` (zero dependência externa obrigatória; renderização nítida em Windows/macOS/Android/iOS).
- **Hierarquia Tipográfica:**
  - *Título de página:* `text-2xl font-bold text-slate-900` (24px)
  - *Título de seção/card:* `font-bold text-slate-900` (16px)
  - *Badge de rastreabilidade (módulo):* `text-xs font-semibold px-2.5 py-1 rounded-full` (12px)
  - *Corpo e inputs:* `text-sm` (14px) · *Metadados e tabelas compactas:* `text-xs` (12px)
- **Geometria e Elevação:**
  - Cards principais: `rounded-2xl border border-slate-200 shadow-xs p-5`
  - Inputs e botões: `rounded-xl` com foco visível `focus:outline-none focus:ring-2 focus:ring-emerald-500`
  - Espaçamento vertical padrão entre blocos: `space-y-6` (24px) e grids com `gap-4` ou `gap-6`.
- **Iconografia:** Biblioteca **Lucide React** (traço uniforme `1.75px`, ícones `w-4 h-4` em botões/listas e `w-5 h-5` em ações móveis).

---

## 4. Layout Responsivo (*Mobile First* — `RNF02`)

| Breakpoint Tailwind | Dispositivo Alvo na Clínica | Comportamento do Layout |
| :--- | :--- | :--- |
| **Base (`< 640px`)** | Smartphone do veterinário/gestor | Topbar fixa com botão hambúrguer; formulários e cards empilhados em 1 coluna (`grid-cols-1`); tabelas com `overflow-x-auto`. |
| **`sm` / `md` (`640px–1023px`)** | Tablet dentro do consultório | Grids de 2 colunas para cards de tutores, agendamentos e KPIs; fácil digitação touch no PEP. |
| **`lg` / `xl` (`>= 1024px`)** | Desktop da recepção | Sidebar fixa à esquerda (`w-72`) com status da API/LGPD no rodapé; conteúdo central limitado a `max-w-7xl`; grade semanal de 7 colunas com Drag-and-Drop. |

### Estrutura Visual do Shell Principal (Wireframe Textual)
```text
+-----------------------+----------------------------------------------------------+
|  [VS] VetSys SaaS     |  [Badge Módulo]                                          |
|  TechVet Solutions    |  Título da Tela                        [SLA Online 99.9%]|
|-----------------------|----------------------------------------------------------|
| > Dashboard & KPIs    |  +----------+  +----------+  +----------+  +----------+  |
|   Agenda Inteligente  |  | Agend.   |  | Tutores  |  | Alertas  |  | Lembretes|  |
|   Tutores & Pets      |  | < 45s    |  | & Pets   |  | Estoque  |  | & R2     |  |
|   Prontuário (PEP)    |  +----------+  +----------+  +----------+  +----------+  |
|   Estoque & Validade  |                                                          |
|   Lembretes 7d/1d     |  +----------------------------+  +--------------------+  |
|   Migração CSV CR-01  |  | Onboarding Assistido (R1)  |  | Baseline EVM       |  |
|-----------------------|  | [x] 1. Tutor/Pet  -> Abrir |  | BAC 65k | EAC 75k  |  |
| API Python: Online    |  | [ ] 2. Agendar    -> Abrir |  | SPI 0.80| CPI 0.86 |  |
| ISO 25010 · LGPD OK   |  | [ ] 3. Prontuário -> Abrir |  +--------------------+  |
+-----------------------+----------------------------------------------------------+
```

---

## 5. Mapa de Fluxos e Padrões das 7 Telas

1. **Dashboard & KPIs (`DashboardView`):** 4 cartões KPI no topo → barra de progresso do Onboarding Assistido (3 passos clicáveis que levam direto à tela da tarefa) → card de Baseline EVM do projeto.
2. **Agenda Inteligente (`AgendaView`):** Alternador `Diária | Semanal (Drag & Drop) | Mensal` → formulário compacto em 1 faixa superior com cronômetro implícito (`< 45s`) → filtros de data/veterinário e legenda de cores → colunas diárias com cards arrastáveis e bloqueio claro de conflito `409`.
3. **Tutores & Pets (`TutoresPetsView`):** Dois formulários lado a lado (*Novo Tutor* com checkbox LGPD + *Vincular Pet 1:N*) → barra de busca instantânea → cards de tutores com botão toggle rápido de status LGPD, CPF mascarado e chips visuais de cada pet.
4. **Prontuário Eletrônico (`ProntuarioView`):** Seletor de paciente no topo exibindo peso atual e alergias em destaque → layout 2/5 + 3/5 (à esquerda, formulário enxuto com bloco colapsável visual de vacina + ref. ficha legada; à direita, linha do tempo cronológica com botão direto *Anexar Exame*).
5. **Estoque & Validade (`EstoqueView`):** Formulário rápido em linha → abas de filtro (`Todos`, `Somente com Alertas`, `Críticos`) → tabela limpa com dias para vencer, badges semânticos e botões rápidos `+1` (entrada) e `-1` (saída).
6. **Lembretes 7d/1d (`LembretesView`):** Card de controle com checkbox didático *"Simular queda da API WhatsApp (Risco R2)"* + botão principal com contador de elegíveis → fila elegível hoje (destacando quem será bloqueado por falta de LGPD) → histórico auditável colorido por status.
7. **Migração CSV CR-01 (`ImportacaoCR01View`):** Botão *Baixar Modelo CSV* → área de texto/upload de `.csv` → fluxo explícito em **2 passos seguros** (`1. Validar Preview` → `2. Confirmar Migração Atômica`) → tabela de erros por linha ou prévia válida → log de auditoria (`CONCLUIDA` vs. `ROLLBACK`).

---

## 6. Padrões de Microcopy, Feedback e Acessibilidade (WCAG 2.1 AA)

- **Prevenção de Erros (Heurística de Nielsen):** Ações destrutivas ou críticas são protegidas por validação prévia (ex.: preview obrigatório na CR-01, bloqueio de saldo negativo no estoque, validação de choque na agenda antes de salvar).
- **Mensagens Claras e Acionáveis:** Erros nunca exibem stack traces ou códigos técnicos secos — explicam o motivo e o próximo passo (ex.: *"Choque de horário detectado: o veterinário já possui atendimento para 'Thor' às 2026-12-11T15:00."*).
- **Acessibilidade:** Uso de elementos HTML semânticos (`<header>`, `<aside>`, `<nav>`, `<main>`, `<article>`, `<table>`), atributos `aria-label` em botões de ícone, campos obrigatórios sinalizados com `*` e `required`, e contraste mínimo de 4.5:1 para textos.
