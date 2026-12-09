from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any

from app.db.connection import db_session
from app.services.tutores_service import ValidationError


def _compute_alerts(item: dict[str, Any], today: date | None = None) -> dict[str, Any]:
    ref_day = today or date.today()
    validade = date.fromisoformat(item["data_validade"])
    dias_para_vencer = (validade - ref_day).days

    alertas: list[str] = []
    severidade = "normal"

    if dias_para_vencer < 0:
        alertas.append("VENCIDO")
        severidade = "critico"
    elif dias_para_vencer <= 30:
        alertas.append("VENCIMENTO_PROXIMO")
        severidade = "alerta"

    if int(item["quantidade"]) <= int(item["estoque_minimo"]):
        alertas.append("ESTOQUE_BAIXO")
        if severidade == "normal":
            severidade = "alerta"
        if int(item["quantidade"]) == 0:
            severidade = "critico"

    enriched = dict(item)
    enriched["dias_para_vencer"] = dias_para_vencer
    enriched["alertas"] = alertas
    enriched["severidade"] = severidade
    return enriched


def list_estoque(
    today: date | None = None, db_path: Path | str | None = None
) -> dict[str, Any]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM estoque_itens ORDER BY data_validade ASC, nome ASC"
        ).fetchall()

    itens = [_compute_alerts(dict(r), today=today) for r in rows]
    resumo = {
        "total_itens": len(itens),
        "vencidos": sum(1 for i in itens if "VENCIDO" in i["alertas"]),
        "vencimento_proximo": sum(1 for i in itens if "VENCIMENTO_PROXIMO" in i["alertas"]),
        "estoque_baixo": sum(1 for i in itens if "ESTOQUE_BAIXO" in i["alertas"]),
    }
    return {"itens": itens, "resumo": resumo}


def create_estoque_item(
    payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    nome = (payload.get("nome") or "").strip()
    categoria = (payload.get("categoria") or "Medicamento").strip()
    lote = (payload.get("lote") or "").strip()
    quantidade = int(payload.get("quantidade", 0))
    estoque_minimo = int(payload.get("estoque_minimo", 5))
    unidade = (payload.get("unidade") or "un").strip()
    data_validade = (payload.get("data_validade") or "").strip()

    if not nome or not lote or not data_validade:
        raise ValidationError("Campos obrigatórios: nome, lote e data_validade.")
    if quantidade < 0 or estoque_minimo < 0:
        raise ValidationError("Quantidade e estoque mínimo não podem ser negativos.")
    try:
        date.fromisoformat(data_validade)
    except ValueError as exc:
        raise ValidationError("data_validade deve estar no formato YYYY-MM-DD.") from exc

    with db_session(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO estoque_itens
                (nome, categoria, lote, quantidade, estoque_minimo, unidade, data_validade)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (nome, categoria, lote, quantidade, estoque_minimo, unidade, data_validade),
        )
        row = conn.execute("SELECT * FROM estoque_itens WHERE id = ?", (cur.lastrowid,)).fetchone()
    return _compute_alerts(dict(row))


def movimentar_estoque(
    item_id: int, payload: dict[str, Any], db_path: Path | str | None = None
) -> dict[str, Any]:
    tipo = (payload.get("tipo") or "").strip().lower()
    quantidade = int(payload.get("quantidade") or 0)
    motivo = (payload.get("motivo") or "").strip()

    if tipo not in {"entrada", "saida"}:
        raise ValidationError("Tipo de movimentação deve ser 'entrada' ou 'saida'.")
    if quantidade <= 0:
        raise ValidationError("Quantidade da movimentação deve ser maior que zero.")

    with db_session(db_path) as conn:
        item = conn.execute("SELECT * FROM estoque_itens WHERE id = ?", (item_id,)).fetchone()
        if not item:
            raise LookupError("Item de estoque não encontrado.")

        atual = int(item["quantidade"])
        novo_saldo = atual + quantidade if tipo == "entrada" else atual - quantidade
        if novo_saldo < 0:
            raise ValidationError(
                f"Saldo insuficiente para saída: disponível {atual} {item['unidade']}."
            )

        conn.execute(
            """
            UPDATE estoque_itens
            SET quantidade = ?, atualizado_em = datetime('now')
            WHERE id = ?
            """,
            (novo_saldo, item_id),
        )
        conn.execute(
            """
            INSERT INTO estoque_movimentacoes (item_id, tipo, quantidade, motivo)
            VALUES (?, ?, ?, ?)
            """,
            (item_id, tipo, quantidade, motivo),
        )
        updated = conn.execute("SELECT * FROM estoque_itens WHERE id = ?", (item_id,)).fetchone()
    return _compute_alerts(dict(updated))


def list_movimentacoes_by_item(
    item_id: int, db_path: Path | str | None = None
) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        item = conn.execute("SELECT id FROM estoque_itens WHERE id = ?", (item_id,)).fetchone()
        if not item:
            raise LookupError("Item de estoque não encontrado.")
        rows = conn.execute(
            """
            SELECT * FROM estoque_movimentacoes
            WHERE item_id = ?
            ORDER BY criado_em DESC, id DESC
            LIMIT 30
            """,
            (item_id,),
        ).fetchall()
    return [dict(r) for r in rows]

