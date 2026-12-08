from __future__ import annotations

import sqlite3
from pathlib import Path

from app.db.connection import db_session

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS tutores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL,
    cpf TEXT DEFAULT '',
    consentimento_lgpd INTEGER NOT NULL DEFAULT 0 CHECK (consentimento_lgpd IN (0, 1)),
    consentimento_em TEXT,
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tutor_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    especie TEXT NOT NULL,
    raca TEXT DEFAULT 'SRD',
    idade_anos REAL DEFAULT 0,
    peso_kg REAL DEFAULT 0,
    alergias TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (tutor_id) REFERENCES tutores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS veterinarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    crmv TEXT NOT NULL UNIQUE,
    especialidade TEXT NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS agendamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pet_id INTEGER NOT NULL,
    veterinario_id INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('consulta', 'cirurgia', 'retorno')),
    data_hora_inicio TEXT NOT NULL,
    duracao_min INTEGER NOT NULL DEFAULT 30 CHECK (duracao_min > 0),
    status TEXT NOT NULL DEFAULT 'agendado'
        CHECK (status IN ('agendado', 'em_atendimento', 'concluido', 'cancelado')),
    observacoes TEXT DEFAULT '',
    tempo_cadastro_seg REAL DEFAULT 25.0,
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
    FOREIGN KEY (veterinario_id) REFERENCES veterinarios(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS prontuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pet_id INTEGER NOT NULL,
    veterinario_id INTEGER NOT NULL,
    agendamento_id INTEGER,
    queixa_motivo TEXT NOT NULL,
    diagnostico TEXT DEFAULT '',
    conduta_prescricao TEXT NOT NULL,
    peso_consulta_kg REAL,
    vacina_nome TEXT DEFAULT '',
    vacina_proxima_dose TEXT DEFAULT '',
    ficha_legada_ref TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
    FOREIGN KEY (veterinario_id) REFERENCES veterinarios(id) ON DELETE RESTRICT,
    FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS exames_anexos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prontuario_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    nome_original TEXT NOT NULL,
    nome_arquivo TEXT NOT NULL,
    tipo_mime TEXT NOT NULL,
    tamanho_bytes INTEGER NOT NULL,
    descricao TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (prontuario_id) REFERENCES prontuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS estoque_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    lote TEXT NOT NULL,
    quantidade INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
    estoque_minimo INTEGER NOT NULL DEFAULT 5 CHECK (estoque_minimo >= 0),
    unidade TEXT NOT NULL DEFAULT 'un',
    data_validade TEXT NOT NULL,
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS estoque_movimentacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    motivo TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (item_id) REFERENCES estoque_itens(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lembretes_enviados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_evento TEXT NOT NULL CHECK (tipo_evento IN ('vacina', 'consulta')),
    referencia_id INTEGER NOT NULL,
    pet_id INTEGER NOT NULL,
    tutor_id INTEGER NOT NULL,
    janela_dias INTEGER NOT NULL CHECK (janela_dias IN (1, 7)),
    canal_tentado TEXT NOT NULL,
    canal_efetivo TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('ENVIADO', 'FALLBACK_EMAIL', 'FALHA', 'BLOQUEADO_LGPD')),
    mensagem TEXT NOT NULL,
    detalhe TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (tipo_evento, referencia_id, janela_dias),
    FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
    FOREIGN KEY (tutor_id) REFERENCES tutores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS onboarding_progresso (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    passo_codigo TEXT NOT NULL UNIQUE,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    concluido INTEGER NOT NULL DEFAULT 0 CHECK (concluido IN (0, 1)),
    concluido_em TEXT
);

CREATE TABLE IF NOT EXISTS importacoes_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arquivo_nome TEXT NOT NULL,
    total_linhas INTEGER NOT NULL,
    importados INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('CONCLUIDA', 'ROLLBACK')),
    detalhes TEXT DEFAULT '',
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pets_tutor ON pets(tutor_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_vet_data ON agendamentos(veterinario_id, data_hora_inicio);
CREATE INDEX IF NOT EXISTS idx_prontuarios_pet ON prontuarios(pet_id);
CREATE INDEX IF NOT EXISTS idx_estoque_validade ON estoque_itens(data_validade);
"""


def run_migrations(db_path: Path | str | None = None) -> None:
    with db_session(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
        _ensure_onboarding_steps(conn)


def _ensure_onboarding_steps(conn: sqlite3.Connection) -> None:
    steps = [
        (
            "tutor_pet",
            "Cadastrar Tutor e Pet",
            "Cadastre seu primeiro tutor com consentimento LGPD e vincule um paciente.",
        ),
        (
            "agendamento",
            "Agendar Primeira Consulta",
            "Crie um agendamento na Agenda Inteligente em menos de 45 segundos.",
        ),
        (
            "prontuario",
            "Registrar Prontuário Eletrônico",
            "Preencha um atendimento enxuto no PEP e valide o histórico do paciente.",
        ),
    ]
    for code, title, desc in steps:
        conn.execute(
            """
            INSERT OR IGNORE INTO onboarding_progresso (passo_codigo, titulo, descricao)
            VALUES (?, ?, ?)
            """,
            (code, title, desc),
        )
