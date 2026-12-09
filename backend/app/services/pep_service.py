from __future__ import annotations

import uuid
from pathlib import Path
from typing import Any

from app.config import ALLOWED_EXAM_EXTENSIONS, MAX_UPLOAD_BYTES, UPLOADS_DIR
from app.db.connection import db_session
from app.services.tutores_service import ValidationError


def list_prontuarios_by_pet(
    pet_id: int, db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        pet_row = conn.execute(
            """
            SELECT p.*, t.nome AS tutor_nome, t.telefone AS tutor_telefone, t.email AS tutor_email
            FROM pets p
            JOIN tutores t ON t.id = p.tutor_id
            WHERE p.id = ?
            """,
            (pet_id,),
        ).fetchone()
        if not pet_row:
            raise LookupError("Paciente (pet) não encontrado.")

        prontuarios_rows = conn.execute(
            """
            SELECT pr.*, v.nome AS veterinario_nome, v.crmv AS veterinario_crmv
            FROM prontuarios pr
            JOIN veterinarios v ON v.id = pr.veterinario_id
            WHERE pr.pet_id = ?
            ORDER BY pr.criado_em DESC, pr.id DESC
            """,
            (pet_id,),
        ).fetchall()

        exames_rows = conn.execute(
            "SELECT * FROM exames_anexos WHERE pet_id = ? ORDER BY criado_em DESC",
            (pet_id,),
        ).fetchall()

    exames_by_prontuario: dict[int, list[dict[str, Any]]] = {}
    for ex in exames_rows:
        item = dict(ex)
        item["url"] = f"/uploads/{item['nome_arquivo']}"
        exames_by_prontuario.setdefault(item["prontuario_id"], []).append(item)

    historico: list[dict[str, Any]] = []
    for pr in prontuarios_rows:
        entry = dict(pr)
        entry["exames"] = exames_by_prontuario.get(entry["id"], [])
        historico.append(entry)

    return {"pet": dict(pet_row), "prontuarios": historico}


def create_prontuario(
    pet_id: int, payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    """Cria registro clínico enxuto (mitigando R1 — Ishikawa: sem excesso de campos obrigatórios)."""
    veterinario_id = payload.get("veterinario_id")
    queixa_motivo = (payload.get("queixa_motivo") or "").strip()
    conduta_prescricao = (payload.get("conduta_prescricao") or "").strip()
    diagnostico = (payload.get("diagnostico") or "").strip()
    peso_raw = payload.get("peso_consulta_kg")
    peso_consulta_kg = float(peso_raw) if peso_raw not in (None, "") else None
    vacina_nome = (payload.get("vacina_nome") or "").strip()
    vacina_proxima_dose = (payload.get("vacina_proxima_dose") or "").strip()
    ficha_legada_ref = (payload.get("ficha_legada_ref") or "").strip()
    agendamento_id = payload.get("agendamento_id")

    if not veterinario_id or not queixa_motivo or not conduta_prescricao:
        raise ValidationError(
            "Campos essenciais obrigatórios: veterinario_id, queixa_motivo e conduta_prescricao."
        )

    with db_session(db_path) as conn:
        pet = conn.execute("SELECT id FROM pets WHERE id = ?", (pet_id,)).fetchone()
        if not pet:
            raise LookupError("Paciente (pet) não encontrado.")
        vet = conn.execute("SELECT id FROM veterinarios WHERE id = ?", (veterinario_id,)).fetchone()
        if not vet:
            raise LookupError("Veterinário não encontrado.")

        cur = conn.execute(
            """
            INSERT INTO prontuarios
                (pet_id, veterinario_id, agendamento_id, queixa_motivo, diagnostico,
                 conduta_prescricao, peso_consulta_kg, vacina_nome, vacina_proxima_dose, ficha_legada_ref)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pet_id,
                int(veterinario_id),
                int(agendamento_id) if agendamento_id else None,
                queixa_motivo,
                diagnostico,
                conduta_prescricao,
                peso_consulta_kg,
                vacina_nome,
                vacina_proxima_dose,
                ficha_legada_ref,
            ),
        )
        pr_id = cur.lastrowid

        if peso_consulta_kg is not None and peso_consulta_kg > 0:
            conn.execute("UPDATE pets SET peso_kg = ? WHERE id = ?", (peso_consulta_kg, pet_id))

        if agendamento_id and payload.get("concluir_agendamento", True):
            conn.execute(
                "UPDATE agendamentos SET status = 'concluido' WHERE id = ?",
                (int(agendamento_id),),
            )

        conn.execute(
            """
            UPDATE onboarding_progresso
            SET concluido = 1, concluido_em = COALESCE(concluido_em, datetime('now'))
            WHERE passo_codigo = 'prontuario'
            """
        )

        row = conn.execute(
            """
            SELECT pr.*, v.nome AS veterinario_nome, v.crmv AS veterinario_crmv
            FROM prontuarios pr
            JOIN veterinarios v ON v.id = pr.veterinario_id
            WHERE pr.id = ?
            """,
            (pr_id,),
        ).fetchone()
    entry = dict(row)
    entry["exames"] = []
    return entry


def save_exam_attachment(
    prontuario_id: int,
    original_filename: str,
    mime_type: str,
    file_bytes: bytes,
    descricao: str = "",
    uploads_dir: Path | None = None,
    db_path: Path | str | None = None,
) -> dict[str, Any]:
    if not original_filename:
        raise ValidationError("Arquivo de exame não informado.")

    ext = Path(original_filename).suffix.lower()
    if ext not in ALLOWED_EXAM_EXTENSIONS:
        raise ValidationError(
            f"Extensão '{ext}' não permitida. Use: {', '.join(sorted(ALLOWED_EXAM_EXTENSIONS))}."
        )
    if len(file_bytes) == 0:
        raise ValidationError("O arquivo enviado está vazio.")
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise ValidationError("Arquivo excede o limite máximo de 5 MB.")

    target_dir = uploads_dir or UPLOADS_DIR
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"exame_{prontuario_id}_{uuid.uuid4().hex[:12]}{ext}"

    with db_session(db_path) as conn:
        pr = conn.execute(
            "SELECT id, pet_id FROM prontuarios WHERE id = ?", (prontuario_id,)
        ).fetchone()
        if not pr:
            raise LookupError("Prontuário não encontrado.")

        (target_dir / safe_name).write_bytes(file_bytes)
        cur = conn.execute(
            """
            INSERT INTO exames_anexos
                (prontuario_id, pet_id, nome_original, nome_arquivo, tipo_mime, tamanho_bytes, descricao)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                prontuario_id,
                pr["pet_id"],
                Path(original_filename).name,
                safe_name,
                mime_type or "application/octet-stream",
                len(file_bytes),
                descricao.strip(),
            ),
        )
        row = conn.execute("SELECT * FROM exames_anexos WHERE id = ?", (cur.lastrowid,)).fetchone()

    item = dict(row)
    item["url"] = f"/uploads/{item['nome_arquivo']}"
    return item
