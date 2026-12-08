from __future__ import annotations

from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from app.db.connection import db_session
from app.services.tutores_service import ValidationError


class ScheduleConflictError(Exception):
    """Choque de horário para o mesmo veterinário (WBS Dictionary 1.3 — HTTP 409)."""


VALID_TIPOS = {"consulta", "cirurgia", "retorno"}
VALID_STATUS = {"agendado", "em_atendimento", "concluido", "cancelado"}


def _parse_dt(value: str) -> datetime:
    try:
        return datetime.fromisoformat(value.strip())
    except ValueError as exc:
        raise ValidationError(
            "Formato inválido de data_hora_inicio. Use ISO YYYY-MM-DDTHH:MM."
        ) from exc


def _has_conflict(
    conn,
    veterinario_id: int,
    start_dt: datetime,
    duracao_min: int,
    exclude_id: int | None = None,
) -> dict[str, Any] | None:
    end_dt = start_dt + timedelta(minutes=duracao_min)
    date_prefix = start_dt.date().isoformat()
    query = """
        SELECT a.id, a.data_hora_inicio, a.duracao_min, p.nome AS pet_nome
        FROM agendamentos a
        JOIN pets p ON p.id = a.pet_id
        WHERE a.veterinario_id = ?
          AND a.status != 'cancelado'
          AND substr(a.data_hora_inicio, 1, 10) = ?
    """
    params: list[Any] = [veterinario_id, date_prefix]
    if exclude_id is not None:
        query += " AND a.id != ?"
        params.append(exclude_id)

    for row in conn.execute(query, params).fetchall():
        existing_start = datetime.fromisoformat(row["data_hora_inicio"])
        existing_end = existing_start + timedelta(minutes=int(row["duracao_min"]))
        if start_dt < existing_end and existing_start < end_dt:
            return dict(row)
    return None


def list_veterinarios(db_path: Path | str | None = None) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM veterinarios WHERE ativo = 1 ORDER BY nome ASC"
        ).fetchall()
    return [dict(r) for r in rows]


def list_agendamentos(
    data_inicio: str | None = None,
    data_fim: str | None = None,
    veterinario_id: int | None = None,
    db_path: Path | str | None = None,
) -> list[dict[str, Any]]:
    query = """
        SELECT a.*,
               p.nome AS pet_nome,
               p.especie AS pet_especie,
               t.id AS tutor_id,
               t.nome AS tutor_nome,
               t.telefone AS tutor_telefone,
               v.nome AS veterinario_nome,
               v.crmv AS veterinario_crmv
        FROM agendamentos a
        JOIN pets p ON p.id = a.pet_id
        JOIN tutores t ON t.id = p.tutor_id
        JOIN veterinarios v ON v.id = a.veterinario_id
        WHERE 1 = 1
    """
    params: list[Any] = []
    if data_inicio:
        query += " AND substr(a.data_hora_inicio, 1, 10) >= ?"
        params.append(data_inicio)
    if data_fim:
        query += " AND substr(a.data_hora_inicio, 1, 10) <= ?"
        params.append(data_fim)
    if veterinario_id:
        query += " AND a.veterinario_id = ?"
        params.append(veterinario_id)
    query += " ORDER BY a.data_hora_inicio ASC"

    with db_session(db_path) as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(r) for r in rows]


def create_agendamento(
    payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    pet_id = payload.get("pet_id")
    veterinario_id = payload.get("veterinario_id")
    tipo = (payload.get("tipo") or "consulta").strip().lower()
    data_hora_inicio = (payload.get("data_hora_inicio") or "").strip()
    duracao_min = int(payload.get("duracao_min") or (60 if tipo == "cirurgia" else 30))
    observacoes = (payload.get("observacoes") or "").strip()
    tempo_cadastro_seg = float(payload.get("tempo_cadastro_seg") or 22.0)

    if not pet_id or not veterinario_id or not data_hora_inicio:
        raise ValidationError("Campos obrigatórios: pet_id, veterinario_id e data_hora_inicio.")
    if tipo not in VALID_TIPOS:
        raise ValidationError(f"Tipo inválido. Use: {', '.join(sorted(VALID_TIPOS))}.")
    if duracao_min <= 0 or duracao_min > 480:
        raise ValidationError("Duração deve estar entre 1 e 480 minutos.")

    start_dt = _parse_dt(data_hora_inicio)
    normalized_start = start_dt.strftime("%Y-%m-%dT%H:%M")

    with db_session(db_path) as conn:
        pet = conn.execute("SELECT id FROM pets WHERE id = ?", (pet_id,)).fetchone()
        if not pet:
            raise LookupError("Paciente (pet) não encontrado.")
        vet = conn.execute("SELECT id FROM veterinarios WHERE id = ?", (veterinario_id,)).fetchone()
        if not vet:
            raise LookupError("Veterinário não encontrado.")

        conflict = _has_conflict(conn, int(veterinario_id), start_dt, duracao_min)
        if conflict:
            raise ScheduleConflictError(
                f"Choque de horário detectado: o veterinário já possui atendimento "
                f"para '{conflict['pet_nome']}' às {conflict['data_hora_inicio']}."
            )

        cur = conn.execute(
            """
            INSERT INTO agendamentos
                (pet_id, veterinario_id, tipo, data_hora_inicio, duracao_min, status, observacoes, tempo_cadastro_seg)
            VALUES (?, ?, ?, ?, ?, 'agendado', ?, ?)
            """,
            (int(pet_id), int(veterinario_id), tipo, normalized_start, duracao_min, observacoes, tempo_cadastro_seg),
        )
        ag_id = cur.lastrowid

        conn.execute(
            """
            UPDATE onboarding_progresso
            SET concluido = 1, concluido_em = COALESCE(concluido_em, datetime('now'))
            WHERE passo_codigo = 'agendamento'
            """
        )

        row = conn.execute(
            """
            SELECT a.*, p.nome AS pet_nome, t.nome AS tutor_nome, v.nome AS veterinario_nome
            FROM agendamentos a
            JOIN pets p ON p.id = a.pet_id
            JOIN tutores t ON t.id = p.tutor_id
            JOIN veterinarios v ON v.id = a.veterinario_id
            WHERE a.id = ?
            """,
            (ag_id,),
        ).fetchone()
    return dict(row)


def update_agendamento(
    agendamento_id: int, payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        existing = conn.execute(
            "SELECT * FROM agendamentos WHERE id = ?", (agendamento_id,)
        ).fetchone()
        if not existing:
            raise LookupError("Agendamento não encontrado.")

        veterinario_id = int(payload.get("veterinario_id", existing["veterinario_id"]))
        tipo = (payload.get("tipo", existing["tipo"]) or "").strip().lower()
        status = (payload.get("status", existing["status"]) or "").strip().lower()
        duracao_min = int(payload.get("duracao_min", existing["duracao_min"]))
        observacoes = (payload.get("observacoes", existing["observacoes"]) or "").strip()
        raw_dt = (payload.get("data_hora_inicio", existing["data_hora_inicio"]) or "").strip()

        if tipo not in VALID_TIPOS:
            raise ValidationError("Tipo de agendamento inválido.")
        if status not in VALID_STATUS:
            raise ValidationError("Status de agendamento inválido.")

        start_dt = _parse_dt(raw_dt)
        normalized_start = start_dt.strftime("%Y-%m-%dT%H:%M")

        if status != "cancelado":
            conflict = _has_conflict(
                conn, veterinario_id, start_dt, duracao_min, exclude_id=agendamento_id
            )
            if conflict:
                raise ScheduleConflictError(
                    f"Não foi possível reagendar: choque de horário com '{conflict['pet_nome']}' "
                    f"às {conflict['data_hora_inicio']}."
                )

        conn.execute(
            """
            UPDATE agendamentos
            SET veterinario_id = ?, tipo = ?, data_hora_inicio = ?,
                duracao_min = ?, status = ?, observacoes = ?
            WHERE id = ?
            """,
            (veterinario_id, tipo, normalized_start, duracao_min, status, observacoes, agendamento_id),
        )
        row = conn.execute(
            """
            SELECT a.*, p.nome AS pet_nome, t.nome AS tutor_nome, v.nome AS veterinario_nome
            FROM agendamentos a
            JOIN pets p ON p.id = a.pet_id
            JOIN tutores t ON t.id = p.tutor_id
            JOIN veterinarios v ON v.id = a.veterinario_id
            WHERE a.id = ?
            """,
            (agendamento_id,),
        ).fetchone()
    return dict(row)
