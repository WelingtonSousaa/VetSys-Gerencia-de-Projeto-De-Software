from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

from app.db.connection import db_session


@dataclass
class DispatchResult:
    ok: bool
    channel: str
    detail: str


class NotificationProvider(ABC):
    """Padrão Adapter para desacoplar provedores externos (mitigação do Risco R2 — API WhatsApp)."""

    @abstractmethod
    def send(self, recipient: str, message: str) -> DispatchResult:
        raise NotImplementedError


class WhatsAppProvider(NotificationProvider):
    def __init__(self, simulate_outage: bool = False) -> None:
        self.simulate_outage = simulate_outage

    def send(self, recipient: str, message: str) -> DispatchResult:
        if self.simulate_outage:
            return DispatchResult(
                ok=False,
                channel="whatsapp",
                detail="Falha simulada na API externa do WhatsApp (Risco R2 acionado).",
            )
        return DispatchResult(
            ok=True,
            channel="whatsapp",
            detail=f"Mensagem WhatsApp entregue para {recipient}.",
        )


class EmailFallbackProvider(NotificationProvider):
    def send(self, recipient: str, message: str) -> DispatchResult:
        return DispatchResult(
            ok=True,
            channel="email",
            detail=f"Fallback de contingência entregue por E-mail para {recipient}.",
        )


def _find_due_events(conn, ref_day: date) -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []

    # 1. Vacinas com próxima dose em +7d ou +1d (RF03)
    vacinas = conn.execute(
        """
        SELECT pr.id AS referencia_id, pr.pet_id, pr.vacina_nome, pr.vacina_proxima_dose,
               p.nome AS pet_nome, t.id AS tutor_id, t.nome AS tutor_nome,
               t.telefone AS tutor_telefone, t.email AS tutor_email, t.consentimento_lgpd
        FROM prontuarios pr
        JOIN pets p ON p.id = pr.pet_id
        JOIN tutores t ON t.id = p.tutor_id
        WHERE pr.vacina_nome != '' AND pr.vacina_proxima_dose != ''
        """
    ).fetchall()

    for row in vacinas:
        try:
            due = date.fromisoformat(row["vacina_proxima_dose"][:10])
        except ValueError:
            continue
        delta = (due - ref_day).days
        if delta in (1, 7):
            candidates.append(
                {
                    "tipo_evento": "vacina",
                    "referencia_id": row["referencia_id"],
                    "pet_id": row["pet_id"],
                    "pet_nome": row["pet_nome"],
                    "tutor_id": row["tutor_id"],
                    "tutor_nome": row["tutor_nome"],
                    "tutor_telefone": row["tutor_telefone"],
                    "tutor_email": row["tutor_email"],
                    "consentimento_lgpd": bool(row["consentimento_lgpd"]),
                    "janela_dias": delta,
                    "data_evento": due.isoformat(),
                    "mensagem": (
                        f"Olá {row['tutor_nome']}! Lembrete VetSys: a vacina '{row['vacina_nome']}' "
                        f"do pet {row['pet_nome']} vence em {delta} dia(s) ({due.isoformat()})."
                    ),
                }
            )

    # 2. Consultas/retornos/cirurgias agendados em +7d ou +1d
    consultas = conn.execute(
        """
        SELECT a.id AS referencia_id, a.pet_id, a.tipo, a.data_hora_inicio,
               p.nome AS pet_nome, t.id AS tutor_id, t.nome AS tutor_nome,
               t.telefone AS tutor_telefone, t.email AS tutor_email, t.consentimento_lgpd
        FROM agendamentos a
        JOIN pets p ON p.id = a.pet_id
        JOIN tutores t ON t.id = p.tutor_id
        WHERE a.status = 'agendado'
        """
    ).fetchall()

    for row in consultas:
        try:
            due = date.fromisoformat(row["data_hora_inicio"][:10])
        except ValueError:
            continue
        delta = (due - ref_day).days
        if delta in (1, 7):
            candidates.append(
                {
                    "tipo_evento": "consulta",
                    "referencia_id": row["referencia_id"],
                    "pet_id": row["pet_id"],
                    "pet_nome": row["pet_nome"],
                    "tutor_id": row["tutor_id"],
                    "tutor_nome": row["tutor_nome"],
                    "tutor_telefone": row["tutor_telefone"],
                    "tutor_email": row["tutor_email"],
                    "consentimento_lgpd": bool(row["consentimento_lgpd"]),
                    "janela_dias": delta,
                    "data_evento": row["data_hora_inicio"],
                    "mensagem": (
                        f"Olá {row['tutor_nome']}! Lembrete VetSys: {row['tipo']} do pet "
                        f"{row['pet_nome']} marcada em {delta} dia(s) ({row['data_hora_inicio']})."
                    ),
                }
            )

    return candidates


def list_lembretes_state(
    today: date | None = None, db_path: Path | str | None = None
) -> dict[str, Any]:
    ref_day = today or date.today()
    with db_session(db_path) as conn:
        candidates = _find_due_events(conn, ref_day)
        sent_keys = {
            (r["tipo_evento"], r["referencia_id"], r["janela_dias"])
            for r in conn.execute(
                "SELECT tipo_evento, referencia_id, janela_dias FROM lembretes_enviados"
            ).fetchall()
        }
        pendentes = [
            c
            for c in candidates
            if (c["tipo_evento"], c["referencia_id"], c["janela_dias"]) not in sent_keys
        ]
        historico = [
            dict(r)
            for r in conn.execute(
                """
                SELECT l.*, p.nome AS pet_nome, t.nome AS tutor_nome
                FROM lembretes_enviados l
                JOIN pets p ON p.id = l.pet_id
                JOIN tutores t ON t.id = l.tutor_id
                ORDER BY l.criado_em DESC, l.id DESC
                """
            ).fetchall()
        ]
    return {"pendentes": pendentes, "historico": historico}


def disparar_lembretes(
    simulate_whatsapp_failure: bool = False,
    today: date | None = None,
    db_path: Path | str | None = None,
    whatsapp_provider: NotificationProvider | None = None,
    email_provider: NotificationProvider | None = None,
) -> dict[str, Any]:
    """
    Executa disparos elegíveis (7 dias e 1 dia antes) com:
    - Bloqueio automático caso tutor não tenha consentimento LGPD;
    - Idempotência (não envia spam duplicado para mesmo evento/janela);
    - Fallback automático para E-mail em caso de falha na API WhatsApp (Mitigação R2).
    """
    ref_day = today or date.today()
    wa = whatsapp_provider or WhatsAppProvider(simulate_outage=simulate_whatsapp_failure)
    email = email_provider or EmailFallbackProvider()

    processados: list[dict[str, Any]] = []
    ignorados_duplicados = 0

    with db_session(db_path) as conn:
        candidates = _find_due_events(conn, ref_day)
        for c in candidates:
            already = conn.execute(
                """
                SELECT id FROM lembretes_enviados
                WHERE tipo_evento = ? AND referencia_id = ? AND janela_dias = ?
                """,
                (c["tipo_evento"], c["referencia_id"], c["janela_dias"]),
            ).fetchone()
            if already:
                ignorados_duplicados += 1
                continue

            if not c["consentimento_lgpd"]:
                status = "BLOQUEADO_LGPD"
                canal_efetivo = "nenhum"
                detalhe = "Disparo bloqueado: tutor sem consentimento LGPD ativo."
            else:
                res_wa = wa.send(c["tutor_telefone"], c["mensagem"])
                if res_wa.ok:
                    status = "ENVIADO"
                    canal_efetivo = "whatsapp"
                    detalhe = res_wa.detail
                else:
                    res_mail = email.send(c["tutor_email"], c["mensagem"])
                    if res_mail.ok:
                        status = "FALLBACK_EMAIL"
                        canal_efetivo = "email"
                        detalhe = f"{res_wa.detail} | {res_mail.detail}"
                    else:
                        status = "FALHA"
                        canal_efetivo = "nenhum"
                        detalhe = f"{res_wa.detail} | {res_mail.detail}"

            cur = conn.execute(
                """
                INSERT INTO lembretes_enviados
                    (tipo_evento, referencia_id, pet_id, tutor_id, janela_dias,
                     canal_tentado, canal_efetivo, status, mensagem, detalhe)
                VALUES (?, ?, ?, ?, ?, 'whatsapp', ?, ?, ?, ?)
                """,
                (
                    c["tipo_evento"],
                    c["referencia_id"],
                    c["pet_id"],
                    c["tutor_id"],
                    c["janela_dias"],
                    canal_efetivo,
                    status,
                    c["mensagem"],
                    detalhe,
                ),
            )
            row = conn.execute(
                """
                SELECT l.*, p.nome AS pet_nome, t.nome AS tutor_nome
                FROM lembretes_enviados l
                JOIN pets p ON p.id = l.pet_id
                JOIN tutores t ON t.id = l.tutor_id
                WHERE l.id = ?
                """,
                (cur.lastrowid,),
            ).fetchone()
            processados.append(dict(row))

    return {
        "processados": processados,
        "total_processados": len(processados),
        "ignorados_duplicados": ignorados_duplicados,
    }
