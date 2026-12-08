from __future__ import annotations

import csv
import io
from datetime import datetime
from pathlib import Path
from typing import Any

from app.db.connection import db_session
from app.services.tutores_service import ValidationError

REQUIRED_COLUMNS = {
    "tutor_nome",
    "tutor_telefone",
    "tutor_email",
    "pet_nome",
    "pet_especie",
}

CSV_TEMPLATE = (
    "tutor_nome,tutor_telefone,tutor_email,consentimento_lgpd,pet_nome,pet_especie,pet_raca,ficha_legada_ref,queixa_inicial,conduta_inicial\n"
    "Fernanda Costa,(88) 99123-4500,fernanda.costa@email.com,sim,Mel,Cão,Poodle,FICHA-2025-101,Histórico migrado do papel,Manter vacinação anual\n"
    "Lucas Oliveira,(88) 99456-7801,lucas.oliveira@email.com,sim,Simba,Gato,SRD,FICHA-2025-102,Migração de prontuário físico,Acompanhamento de rotina\n"
)


def _parse_bool(raw: str) -> bool:
    return (raw or "").strip().lower() in {"1", "true", "sim", "s", "yes", "y"}


def preview_csv_import(csv_text: str) -> dict[str, Any]:
    """
    CR-01: Valida CSV linha a linha sem alterar o banco (Mitigação R1 + R3).
    """
    if not (csv_text or "").strip():
        raise ValidationError("Conteúdo CSV vazio.")

    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    fieldnames = {f.strip() for f in (reader.fieldnames or []) if f}
    missing = sorted(REQUIRED_COLUMNS - fieldnames)
    if missing:
        raise ValidationError(
            f"Colunas obrigatórias ausentes no CSV: {', '.join(missing)}."
        )

    valid_rows: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []

    for idx, raw_row in enumerate(reader, start=2):
        row = {(k or "").strip(): (v or "").strip() for k, v in raw_row.items()}
        row_errors: list[str] = []

        if not row.get("tutor_nome"):
            row_errors.append("tutor_nome obrigatório")
        if not row.get("tutor_telefone"):
            row_errors.append("tutor_telefone obrigatório")
        if not row.get("tutor_email") or "@" not in row.get("tutor_email", ""):
            row_errors.append("tutor_email inválido")
        if not row.get("pet_nome"):
            row_errors.append("pet_nome obrigatório")
        if not row.get("pet_especie"):
            row_errors.append("pet_especie obrigatório")

        if row_errors:
            errors.append({"linha": idx, "erros": row_errors, "dados": row})
        else:
            valid_rows.append(
                {
                    "linha": idx,
                    "tutor_nome": row["tutor_nome"],
                    "tutor_telefone": row["tutor_telefone"],
                    "tutor_email": row["tutor_email"],
                    "consentimento_lgpd": _parse_bool(row.get("consentimento_lgpd", "sim")),
                    "pet_nome": row["pet_nome"],
                    "pet_especie": row["pet_especie"],
                    "pet_raca": row.get("pet_raca") or "SRD",
                    "ficha_legada_ref": row.get("ficha_legada_ref") or f"CSV-L{idx}",
                    "queixa_inicial": row.get("queixa_inicial") or "Migração de prontuário legado (CR-01)",
                    "conduta_inicial": row.get("conduta_inicial") or "Histórico importado sob modo transição híbrida.",
                }
            )

    return {
        "total_linhas": len(valid_rows) + len(errors),
        "validas": len(valid_rows),
        "com_erro": len(errors),
        "pode_importar": len(valid_rows) > 0 and len(errors) == 0,
        "preview_validas": valid_rows,
        "erros": errors,
    }


def confirmar_csv_import(
    csv_text: str,
    arquivo_nome: str = "importacao_legada.csv",
    db_path: Path | str | None = None,
) -> dict[str, Any]:
    """
    CR-01: Executa importação em transação atômica.
    Se houver qualquer linha inválida, executa ROLLBACK completo evitando corrupção (Mitigação R3).
    """
    analysis = preview_csv_import(csv_text)

    if analysis["com_erro"] > 0 or analysis["validas"] == 0:
        with db_session(db_path) as conn:
            conn.execute(
                """
                INSERT INTO importacoes_log (arquivo_nome, total_linhas, importados, status, detalhes)
                VALUES (?, ?, 0, 'ROLLBACK', ?)
                """,
                (
                    arquivo_nome,
                    analysis["total_linhas"],
                    f"Rollback preventivo (R3): {analysis['com_erro']} linha(s) com erro de validação.",
                ),
            )
        raise ValidationError(
            f"Importação cancelada com rollback completo (R3): {analysis['com_erro']} erro(s) encontrado(s). "
            "Corrija o CSV no preview antes de confirmar."
        )

    now_iso = datetime.now().isoformat(timespec="seconds")
    imported_count = 0

    with db_session(db_path) as conn:
        default_vet = conn.execute(
            "SELECT id FROM veterinarios ORDER BY id ASC LIMIT 1"
        ).fetchone()
        vet_id = default_vet["id"] if default_vet else None

        for item in analysis["preview_validas"]:
            existing_tutor = conn.execute(
                "SELECT id FROM tutores WHERE LOWER(email) = LOWER(?)",
                (item["tutor_email"],),
            ).fetchone()
            if existing_tutor:
                tutor_id = existing_tutor["id"]
            else:
                cur_t = conn.execute(
                    """
                    INSERT INTO tutores (nome, telefone, email, consentimento_lgpd, consentimento_em)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        item["tutor_nome"],
                        item["tutor_telefone"],
                        item["tutor_email"],
                        int(item["consentimento_lgpd"]),
                        now_iso if item["consentimento_lgpd"] else None,
                    ),
                )
                tutor_id = cur_t.lastrowid

            cur_p = conn.execute(
                """
                INSERT INTO pets (tutor_id, nome, especie, raca)
                VALUES (?, ?, ?, ?)
                """,
                (tutor_id, item["pet_nome"], item["pet_especie"], item["pet_raca"]),
            )
            pet_id = cur_p.lastrowid

            if vet_id is not None:
                conn.execute(
                    """
                    INSERT INTO prontuarios
                        (pet_id, veterinario_id, queixa_motivo, conduta_prescricao, ficha_legada_ref)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        pet_id,
                        vet_id,
                        item["queixa_inicial"],
                        item["conduta_inicial"],
                        item["ficha_legada_ref"],
                    ),
                )
            imported_count += 1

        conn.execute(
            """
            INSERT INTO importacoes_log (arquivo_nome, total_linhas, importados, status, detalhes)
            VALUES (?, ?, ?, 'CONCLUIDA', ?)
            """,
            (
                arquivo_nome,
                analysis["total_linhas"],
                imported_count,
                f"Migração assistida CR-01 concluída com integridade transacional ({imported_count} registros).",
            ),
        )

    return {
        "status": "CONCLUIDA",
        "arquivo_nome": arquivo_nome,
        "importados": imported_count,
        "total_linhas": analysis["total_linhas"],
    }


def list_importacoes_log(db_path: Path | str | None = None) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM importacoes_log ORDER BY criado_em DESC, id DESC LIMIT 20"
        ).fetchall()
    return [dict(r) for r in rows]
