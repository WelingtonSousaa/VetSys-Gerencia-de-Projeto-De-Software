from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any

from app.db.connection import db_session


class ValidationError(ValueError):
    """Erro de validação de entrada ou regra de negócio."""


def _mask_cpf(cpf: str) -> str:
    digits = "".join(ch for ch in (cpf or "") if ch.isdigit())
    if len(digits) == 11:
        return f"***.{digits[3:6]}.{digits[6:9]}-**"
    return "" if not cpf else "***"


def list_tutores_with_pets(
    search: str = "", db_path: Path | str | None = None
) -> list[dict[str, Any]]:
    term = f"%{search.strip().lower()}%" if search.strip() else None
    with db_session(db_path) as conn:
        if term:
            tutores_rows = conn.execute(
                """
                SELECT DISTINCT t.*
                FROM tutores t
                LEFT JOIN pets p ON p.tutor_id = t.id
                WHERE LOWER(t.nome) LIKE ?
                   OR LOWER(t.telefone) LIKE ?
                   OR LOWER(t.email) LIKE ?
                   OR LOWER(COALESCE(p.nome, '')) LIKE ?
                ORDER BY t.nome ASC
                """,
                (term, term, term, term),
            ).fetchall()
        else:
            tutores_rows = conn.execute("SELECT * FROM tutores ORDER BY nome ASC").fetchall()

        pets_rows = conn.execute("SELECT * FROM pets ORDER BY nome ASC").fetchall()

    pets_by_tutor: dict[int, list[dict[str, Any]]] = {}
    for p in pets_rows:
        item = dict(p)
        pets_by_tutor.setdefault(item["tutor_id"], []).append(item)

    result: list[dict[str, Any]] = []
    for t in tutores_rows:
        tutor = dict(t)
        tutor["consentimento_lgpd"] = bool(tutor["consentimento_lgpd"])
        tutor["cpf_mascarado"] = _mask_cpf(tutor.get("cpf", ""))
        tutor["pets"] = pets_by_tutor.get(tutor["id"], [])
        result.append(tutor)
    return result


def create_tutor(payload: dict[str, Any], db_path: Path | str | None = None) -> dict[str, Any]:
    nome = (payload.get("nome") or "").strip()
    telefone = (payload.get("telefone") or "").strip()
    email = (payload.get("email") or "").strip()
    cpf = (payload.get("cpf") or "").strip()
    consentimento = bool(payload.get("consentimento_lgpd", False))

    if not nome or not telefone or not email:
        raise ValidationError("Campos obrigatórios: nome, telefone e email.")
    if "@" not in email:
        raise ValidationError("E-mail informado é inválido.")

    consentimento_em = datetime.now().isoformat(timespec="seconds") if consentimento else None

    with db_session(db_path) as conn:
        dup = conn.execute(
            "SELECT id FROM tutores WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()
        if dup:
            raise ValidationError("Já existe um tutor cadastrado com este e-mail.")

        cur = conn.execute(
            """
            INSERT INTO tutores (nome, telefone, email, cpf, consentimento_lgpd, consentimento_em)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (nome, telefone, email, cpf, int(consentimento), consentimento_em),
        )
        tutor_id = cur.lastrowid
        row = conn.execute("SELECT * FROM tutores WHERE id = ?", (tutor_id,)).fetchone()

    tutor = dict(row)
    tutor["consentimento_lgpd"] = bool(tutor["consentimento_lgpd"])
    tutor["cpf_mascarado"] = _mask_cpf(tutor.get("cpf", ""))
    tutor["pets"] = []
    return tutor


def update_tutor(
    tutor_id: int, payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        existing = conn.execute("SELECT * FROM tutores WHERE id = ?", (tutor_id,)).fetchone()
        if not existing:
            raise LookupError("Tutor não encontrado.")

        nome = (payload.get("nome", existing["nome"]) or "").strip()
        telefone = (payload.get("telefone", existing["telefone"]) or "").strip()
        email = (payload.get("email", existing["email"]) or "").strip()
        cpf = (payload.get("cpf", existing["cpf"]) or "").strip()
        consentimento = bool(payload.get("consentimento_lgpd", bool(existing["consentimento_lgpd"])))
        consentimento_em = (
            existing["consentimento_em"] or datetime.now().isoformat(timespec="seconds")
            if consentimento
            else None
        )

        if not nome or not telefone or not email:
            raise ValidationError("Campos obrigatórios: nome, telefone e email.")

        conn.execute(
            """
            UPDATE tutores
            SET nome = ?, telefone = ?, email = ?, cpf = ?, consentimento_lgpd = ?, consentimento_em = ?
            WHERE id = ?
            """,
            (nome, telefone, email, cpf, int(consentimento), consentimento_em, tutor_id),
        )
        row = conn.execute("SELECT * FROM tutores WHERE id = ?", (tutor_id,)).fetchone()

    tutor = dict(row)
    tutor["consentimento_lgpd"] = bool(tutor["consentimento_lgpd"])
    tutor["cpf_mascarado"] = _mask_cpf(tutor.get("cpf", ""))
    return tutor


def list_pets(tutor_id: int | None = None, db_path: Path | str | None = None) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        if tutor_id is not None:
            rows = conn.execute(
                """
                SELECT p.*, t.nome AS tutor_nome, t.telefone AS tutor_telefone, t.consentimento_lgpd
                FROM pets p
                JOIN tutores t ON t.id = p.tutor_id
                WHERE p.tutor_id = ?
                ORDER BY p.nome ASC
                """,
                (tutor_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT p.*, t.nome AS tutor_nome, t.telefone AS tutor_telefone, t.consentimento_lgpd
                FROM pets p
                JOIN tutores t ON t.id = p.tutor_id
                ORDER BY p.nome ASC
                """
            ).fetchall()
    return [dict(r) for r in rows]


def create_pet(payload: dict[str, Any], db_path: Path | str | None = None) -> dict[str, Any]:
    tutor_id = payload.get("tutor_id")
    nome = (payload.get("nome") or "").strip()
    especie = (payload.get("especie") or "").strip()
    raca = (payload.get("raca") or "SRD").strip()
    idade_anos = float(payload.get("idade_anos") or 0)
    peso_kg = float(payload.get("peso_kg") or 0)
    alergias = (payload.get("alergias") or "").strip()

    if not tutor_id or not nome or not especie:
        raise ValidationError("Campos obrigatórios: tutor_id, nome e especie.")
    if idade_anos < 0 or peso_kg < 0:
        raise ValidationError("Idade e peso não podem ser negativos.")

    with db_session(db_path) as conn:
        tutor = conn.execute("SELECT id FROM tutores WHERE id = ?", (tutor_id,)).fetchone()
        if not tutor:
            raise LookupError("Tutor informado não existe.")

        cur = conn.execute(
            """
            INSERT INTO pets (tutor_id, nome, especie, raca, idade_anos, peso_kg, alergias)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (int(tutor_id), nome, especie, raca, idade_anos, peso_kg, alergias),
        )
        pet_id = cur.lastrowid
        # Marca passo de onboarding tutor_pet como concluído (R1)
        conn.execute(
            """
            UPDATE onboarding_progresso
            SET concluido = 1, concluido_em = COALESCE(concluido_em, datetime('now'))
            WHERE passo_codigo = 'tutor_pet'
            """
        )
        row = conn.execute(
            """
            SELECT p.*, t.nome AS tutor_nome
            FROM pets p JOIN tutores t ON t.id = p.tutor_id
            WHERE p.id = ?
            """,
            (pet_id,),
        ).fetchone()
    return dict(row)


def update_pet(
    pet_id: int, payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        existing = conn.execute("SELECT * FROM pets WHERE id = ?", (pet_id,)).fetchone()
        if not existing:
            raise LookupError("Paciente (pet) não encontrado.")

        nome = (payload.get("nome", existing["nome"]) or "").strip()
        especie = (payload.get("especie", existing["especie"]) or "").strip()
        raca = (payload.get("raca", existing["raca"]) or "SRD").strip()
        idade_anos = float(payload.get("idade_anos", existing["idade_anos"]) or 0)
        peso_kg = float(payload.get("peso_kg", existing["peso_kg"]) or 0)
        alergias = (payload.get("alergias", existing["alergias"]) or "").strip()

        if not nome or not especie:
            raise ValidationError("Campos obrigatórios: nome e especie.")
        if idade_anos < 0 or peso_kg < 0:
            raise ValidationError("Idade e peso não podem ser negativos.")

        conn.execute(
            """
            UPDATE pets
            SET nome = ?, especie = ?, raca = ?, idade_anos = ?, peso_kg = ?, alergias = ?
            WHERE id = ?
            """,
            (nome, especie, raca, idade_anos, peso_kg, alergias, pet_id),
        )
        row = conn.execute(
            """
            SELECT p.*, t.nome AS tutor_nome
            FROM pets p JOIN tutores t ON t.id = p.tutor_id
            WHERE p.id = ?
            """,
            (pet_id,),
        ).fetchone()
    return dict(row)

