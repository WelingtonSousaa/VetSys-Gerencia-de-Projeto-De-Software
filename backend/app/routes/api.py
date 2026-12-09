from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any

from flask import Blueprint, Response, current_app, jsonify, request

from app.services import (
    agenda_service,
    estoque_service,
    importacao_service,
    kpis_service,
    lembretes_service,
    pep_service,
    tutores_service,
)
from app.services.agenda_service import ScheduleConflictError
from app.services.tutores_service import ValidationError

api_bp = Blueprint("api", __name__)


def _db_path() -> Path | str | None:
    return current_app.config.get("DB_PATH")


def _uploads_dir() -> Path | None:
    val = current_app.config.get("UPLOADS_DIR")
    return Path(val) if val else None


def _json_payload() -> dict[str, Any]:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {}
    return data


@api_bp.errorhandler(ValidationError)
def handle_validation_error(err: ValidationError):
    return jsonify({"error": str(err)}), 400


@api_bp.errorhandler(LookupError)
def handle_not_found(err: LookupError):
    return jsonify({"error": str(err)}), 404


@api_bp.errorhandler(ScheduleConflictError)
def handle_schedule_conflict(err: ScheduleConflictError):
    return jsonify({"error": str(err), "code": "SCHEDULE_CONFLICT"}), 409


# --- Healthcheck (RNF01 — 99,9% disponibilidade) ---
@api_bp.get("/health")
def health():
    data = kpis_service.get_health_status(db_path=_db_path())
    code = 200 if data["status"] == "ok" else 503
    return jsonify(data), code


# --- US01: Tutores & Pets (RF01 + LGPD) ---
@api_bp.get("/api/tutores")
def get_tutores():
    q = request.args.get("q", "")
    return jsonify(tutores_service.list_tutores_with_pets(search=q, db_path=_db_path()))


@api_bp.post("/api/tutores")
def post_tutor():
    created = tutores_service.create_tutor(_json_payload(), db_path=_db_path())
    return jsonify(created), 201


@api_bp.put("/api/tutores/<int:tutor_id>")
def put_tutor(tutor_id: int):
    updated = tutores_service.update_tutor(tutor_id, _json_payload(), db_path=_db_path())
    return jsonify(updated)


@api_bp.get("/api/pets")
def get_pets():
    tutor_id = request.args.get("tutor_id", type=int)
    return jsonify(tutores_service.list_pets(tutor_id=tutor_id, db_path=_db_path()))


@api_bp.post("/api/pets")
def post_pet():
    created = tutores_service.create_pet(_json_payload(), db_path=_db_path())
    return jsonify(created), 201


@api_bp.put("/api/pets/<int:pet_id>")
def put_pet(pet_id: int):
    updated = tutores_service.update_pet(pet_id, _json_payload(), db_path=_db_path())
    return jsonify(updated)


# --- US02: Agenda Inteligente (RF02 / EAP 1.3) ---
@api_bp.get("/api/veterinarios")
def get_veterinarios():
    return jsonify(agenda_service.list_veterinarios(db_path=_db_path()))


@api_bp.get("/api/agendamentos")
def get_agendamentos():
    data_inicio = request.args.get("data_inicio")
    data_fim = request.args.get("data_fim")
    vet_id = request.args.get("veterinario_id", type=int)
    return jsonify(
        agenda_service.list_agendamentos(
            data_inicio=data_inicio,
            data_fim=data_fim,
            veterinario_id=vet_id,
            db_path=_db_path(),
        )
    )


@api_bp.post("/api/agendamentos")
def post_agendamento():
    created = agenda_service.create_agendamento(_json_payload(), db_path=_db_path())
    return jsonify(created), 201


@api_bp.put("/api/agendamentos/<int:agendamento_id>")
def put_agendamento(agendamento_id: int):
    updated = agenda_service.update_agendamento(
        agendamento_id, _json_payload(), db_path=_db_path()
    )
    return jsonify(updated)


# --- US03: Prontuário Eletrônico do Paciente — PEP (EAP 1.4) ---
@api_bp.get("/api/pets/<int:pet_id>/prontuarios")
def get_pet_prontuarios(pet_id: int):
    return jsonify(pep_service.list_prontuarios_by_pet(pet_id, db_path=_db_path()))


@api_bp.post("/api/pets/<int:pet_id>/prontuarios")
def post_pet_prontuario(pet_id: int):
    created = pep_service.create_prontuario(pet_id, _json_payload(), db_path=_db_path())
    return jsonify(created), 201


@api_bp.post("/api/prontuarios/<int:prontuario_id>/exames")
def post_prontuario_exame(prontuario_id: int):
    file = request.files.get("arquivo")
    if file is None:
        raise ValidationError("Envie o arquivo no campo multipart 'arquivo'.")
    descricao = request.form.get("descricao", "")
    saved = pep_service.save_exam_attachment(
        prontuario_id=prontuario_id,
        original_filename=file.filename or "",
        mime_type=file.mimetype or "application/octet-stream",
        file_bytes=file.read(),
        descricao=descricao,
        uploads_dir=_uploads_dir(),
        db_path=_db_path(),
    )
    return jsonify(saved), 201


# --- US04: Gestão de Estoque (EAP 1.5) ---
@api_bp.get("/api/estoque")
def get_estoque():
    return jsonify(estoque_service.list_estoque(db_path=_db_path()))


@api_bp.post("/api/estoque")
def post_estoque():
    created = estoque_service.create_estoque_item(_json_payload(), db_path=_db_path())
    return jsonify(created), 201


@api_bp.get("/api/estoque/<int:item_id>/movimentacoes")
def get_estoque_movimentacoes(item_id: int):
    return jsonify(estoque_service.list_movimentacoes_by_item(item_id, db_path=_db_path()))


@api_bp.post("/api/estoque/<int:item_id>/movimentacoes")
def post_estoque_movimentacao(item_id: int):
    updated = estoque_service.movimentar_estoque(
        item_id, _json_payload(), db_path=_db_path()
    )
    return jsonify(updated)


# --- US05: Motor de Lembretes 7d/1d + Fallback R2 (RF03 / CPM) ---
@api_bp.get("/api/lembretes")
def get_lembretes():
    ref_raw = request.args.get("data_referencia")
    ref_day = date.fromisoformat(ref_raw) if ref_raw else None
    return jsonify(lembretes_service.list_lembretes_state(today=ref_day, db_path=_db_path()))


@api_bp.post("/api/lembretes/disparar")
def post_disparar_lembretes():
    body = _json_payload()
    simulate_failure = bool(body.get("simular_falha_whatsapp", False))
    ref_raw = body.get("data_referencia")
    ref_day = date.fromisoformat(ref_raw) if ref_raw else None
    result = lembretes_service.disparar_lembretes(
        simulate_whatsapp_failure=simulate_failure,
        today=ref_day,
        db_path=_db_path(),
    )
    return jsonify(result)


# --- Task #58: Dashboard de KPIs & Onboarding Assistido ---
@api_bp.get("/api/kpis")
def get_kpis():
    return jsonify(kpis_service.get_kpis_dashboard(db_path=_db_path()))


@api_bp.put("/api/onboarding/<string:passo_codigo>")
def put_onboarding(passo_codigo: str):
    body = _json_payload()
    concluido = bool(body.get("concluido", True))
    return jsonify(
        kpis_service.toggle_onboarding_step(
            passo_codigo, concluido=concluido, db_path=_db_path()
        )
    )


# --- CR-01 (#59): Importação Assistida de Prontuários Legados (CSV) ---
@api_bp.get("/api/importacao/modelo")
def get_importacao_modelo():
    return Response(
        importacao_service.CSV_TEMPLATE,
        mimetype="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=modelo_vetsys_cr01.csv"},
    )


@api_bp.get("/api/importacao/historico")
def get_importacao_historico():
    return jsonify(importacao_service.list_importacoes_log(db_path=_db_path()))


@api_bp.post("/api/importacao/preview")
def post_importacao_preview():
    body = _json_payload()
    return jsonify(importacao_service.preview_csv_import(body.get("csv_text", "")))


@api_bp.post("/api/importacao/confirmar")
def post_importacao_confirmar():
    body = _json_payload()
    res = importacao_service.confirmar_csv_import(
        csv_text=body.get("csv_text", ""),
        arquivo_nome=body.get("arquivo_nome") or "importacao_legada.csv",
        db_path=_db_path(),
    )
    return jsonify(res), 201
