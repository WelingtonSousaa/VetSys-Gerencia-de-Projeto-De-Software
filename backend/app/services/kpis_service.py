from __future__ import annotations

import time
from datetime import datetime
from pathlib import Path
from typing import Any

from app.db.connection import db_session
from app.services.estoque_service import list_estoque

APP_START_TIME = time.monotonic()


def get_health_status(db_path: Path | str | None = None) -> dict[str, Any]:
    t0 = time.perf_counter()
    db_ok = True
    try:
        with db_session(db_path) as conn:
            conn.execute("SELECT 1").fetchone()
    except Exception:
        db_ok = False
    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    uptime_seconds = round(time.monotonic() - APP_START_TIME, 1)

    return {
        "status": "ok" if db_ok else "degraded",
        "service": "VetSys API (Python/Flask)",
        "database": "connected" if db_ok else "error",
        "latency_ms": latency_ms,
        "uptime_seconds": uptime_seconds,
        "sla_target": "99.9%",
        "timestamp": datetime.now().isoformat(timespec="seconds"),
    }


def get_kpis_dashboard(db_path: Path | str | None = None) -> dict[str, Any]:
    with db_session(db_path) as conn:
        total_tutores = conn.execute("SELECT COUNT(*) FROM tutores").fetchone()[0]
        tutores_lgpd = conn.execute(
            "SELECT COUNT(*) FROM tutores WHERE consentimento_lgpd = 1"
        ).fetchone()[0]
        total_pets = conn.execute("SELECT COUNT(*) FROM pets").fetchone()[0]
        total_prontuarios = conn.execute("SELECT COUNT(*) FROM prontuarios").fetchone()[0]

        ag_rows = conn.execute(
            """
            SELECT tipo, status, tempo_cadastro_seg
            FROM agendamentos
            """
        ).fetchall()

        lembretes_rows = conn.execute(
            "SELECT status FROM lembretes_enviados"
        ).fetchall()

        onboarding_rows = [
            dict(r)
            for r in conn.execute(
                "SELECT passo_codigo, titulo, descricao, concluido, concluido_em FROM onboarding_progresso ORDER BY id ASC"
            ).fetchall()
        ]

    estoque_data = list_estoque(db_path=db_path)
    total_agendamentos = len(ag_rows)
    ativos = [r for r in ag_rows if r["status"] != "cancelado"]
    tempos = [float(r["tempo_cadastro_seg"]) for r in ag_rows if r["tempo_cadastro_seg"]]
    tempo_medio_agendamento = round(sum(tempos) / len(tempos), 1) if tempos else 0.0

    por_tipo = {"consulta": 0, "cirurgia": 0, "retorno": 0}
    for r in ativos:
        por_tipo[r["tipo"]] = por_tipo.get(r["tipo"], 0) + 1

    onboarding_concluidos = sum(1 for s in onboarding_rows if s["concluido"])
    onboarding_pct = (
        round((onboarding_concluidos / len(onboarding_rows)) * 100, 1)
        if onboarding_rows
        else 0.0
    )

    lembretes_enviados = sum(
        1 for r in lembretes_rows if r["status"] in ("ENVIADO", "FALLBACK_EMAIL")
    )
    lembretes_fallback = sum(1 for r in lembretes_rows if r["status"] == "FALLBACK_EMAIL")
    lembretes_bloqueados_lgpd = sum(1 for r in lembretes_rows if r["status"] == "BLOQUEADO_LGPD")

    return {
        "saude_servico": get_health_status(db_path=db_path),
        "operacao": {
            "total_tutores": total_tutores,
            "tutores_com_lgpd": tutores_lgpd,
            "total_pets": total_pets,
            "total_prontuarios": total_prontuarios,
            "total_agendamentos": total_agendamentos,
            "agendamentos_por_tipo": por_tipo,
        },
        "qualidade_iso25010": {
            "tempo_medio_agendamento_seg": tempo_medio_agendamento,
            "meta_agendamento_seg": 45.0,
            "atende_meta_agendamento": tempo_medio_agendamento < 45.0,
            "disponibilidade_alvo": "99.9%",
            "vulnerabilidades_criticas": 0,
            "taxa_onboarding_pct": onboarding_pct,
            "meta_onboarding_pct": 95.0,
        },
        "estoque": estoque_data["resumo"],
        "lembretes": {
            "total_disparos_validos": lembretes_enviados,
            "fallbacks_email_r2": lembretes_fallback,
            "bloqueados_lgpd": lembretes_bloqueados_lgpd,
        },
        "evm_referencia_projeto": {
            "bac": 65000.0,
            "pv_mes3": 32500.0,
            "ev_mes3": 26000.0,
            "ac_mes3": 30000.0,
            "spi": 0.80,
            "cpi": 0.86,
            "eac": 75581.0,
            "tcpi": 1.11,
        },
        "onboarding": {
            "passos": [
                {**s, "concluido": bool(s["concluido"])} for s in onboarding_rows
            ],
            "concluidos": onboarding_concluidos,
            "total": len(onboarding_rows),
            "percentual": onboarding_pct,
        },
    }


def toggle_onboarding_step(
    passo_codigo: str, concluido: bool = True, db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        row = conn.execute(
            "SELECT * FROM onboarding_progresso WHERE passo_codigo = ?", (passo_codigo,)
        ).fetchone()
        if not row:
            raise LookupError("Passo de onboarding não encontrado.")
        conn.execute(
            """
            UPDATE onboarding_progresso
            SET concluido = ?, concluido_em = CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END
            WHERE passo_codigo = ?
            """,
            (int(concluido), int(concluido), passo_codigo),
        )
        updated = conn.execute(
            "SELECT * FROM onboarding_progresso WHERE passo_codigo = ?", (passo_codigo,)
        ).fetchone()
    item = dict(updated)
    item["concluido"] = bool(item["concluido"])
    return item
