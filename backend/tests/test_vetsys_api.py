from __future__ import annotations

import io
from datetime import date, timedelta


def test_healthcheck_rnf01(client):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["sla_target"] == "99.9%"


def test_us01_tutores_pets_lgpd_and_search(client):
    # Cria tutor com consentimento LGPD
    res = client.post(
        "/api/tutores",
        json={
            "nome": "Mariana Silva",
            "telefone": "(88) 99900-1122",
            "email": "mariana.silva@email.com",
            "cpf": "111.222.333-44",
            "consentimento_lgpd": True,
        },
    )
    assert res.status_code == 201
    tutor = res.get_json()
    assert tutor["consentimento_lgpd"] is True
    assert tutor["cpf_mascarado"] == "***.222.333-**"

    # Vincula 2 pets ao mesmo tutor (relação 1:N — RF01)
    p1 = client.post(
        "/api/pets",
        json={"tutor_id": tutor["id"], "nome": "Pipoca", "especie": "Cão", "raca": "Shih-Tzu", "peso_kg": 5.2},
    )
    p2 = client.post(
        "/api/pets",
        json={"tutor_id": tutor["id"], "nome": "Nina", "especie": "Gato", "raca": "SRD", "peso_kg": 3.8},
    )
    assert p1.status_code == 201
    assert p2.status_code == 201

    # Busca por nome do pet retorna o tutor com ambos os pets
    search = client.get("/api/tutores?q=Pipoca").get_json()
    assert len(search) == 1
    assert len(search[0]["pets"]) == 2

    # Impede e-mail duplicado
    dup = client.post(
        "/api/tutores",
        json={
            "nome": "Duplicada",
            "telefone": "(88) 90000-0000",
            "email": "mariana.silva@email.com",
        },
    )
    assert dup.status_code == 400


def test_us02_agenda_prevents_schedule_conflict_409(client):
    slot = (date.today() + timedelta(days=3)).isoformat() + "T15:00"
    first = client.post(
        "/api/agendamentos",
        json={
            "pet_id": 1,
            "veterinario_id": 1,
            "tipo": "consulta",
            "data_hora_inicio": slot,
            "duracao_min": 30,
            "tempo_cadastro_seg": 19.5,
        },
    )
    assert first.status_code == 201
    ag_id = first.get_json()["id"]

    # Choque de horário (sobreposição parcial às 15:15 para o mesmo veterinário) -> 409 Conflict
    overlap_slot = (date.today() + timedelta(days=3)).isoformat() + "T15:15"
    conflict = client.post(
        "/api/agendamentos",
        json={
            "pet_id": 2,
            "veterinario_id": 1,
            "tipo": "retorno",
            "data_hora_inicio": overlap_slot,
            "duracao_min": 30,
        },
    )
    assert conflict.status_code == 409
    assert conflict.get_json()["code"] == "SCHEDULE_CONFLICT"

    # Outro veterinário no mesmo horário é permitido
    other_vet = client.post(
        "/api/agendamentos",
        json={
            "pet_id": 2,
            "veterinario_id": 2,
            "tipo": "retorno",
            "data_hora_inicio": overlap_slot,
            "duracao_min": 30,
        },
    )
    assert other_vet.status_code == 201

    # Reagendamento válido e cancelamento
    resched = client.put(
        f"/api/agendamentos/{ag_id}",
        json={"data_hora_inicio": (date.today() + timedelta(days=3)).isoformat() + "T16:00"},
    )
    assert resched.status_code == 200
    cancel = client.put(f"/api/agendamentos/{ag_id}", json={"status": "cancelado"})
    assert cancel.status_code == 200
    assert cancel.get_json()["status"] == "cancelado"


def test_us03_pep_enxuto_and_exam_upload(client):
    # Campos essenciais enxutos (Mitigação R1)
    pr = client.post(
        "/api/pets/1/prontuarios",
        json={
            "veterinario_id": 1,
            "queixa_motivo": "Revisão pós-vacina",
            "conduta_prescricao": "Alta clínica, retorno em 6 meses.",
            "peso_consulta_kg": 30.1,
            "vacina_nome": "Gripe Canina",
            "vacina_proxima_dose": (date.today() + timedelta(days=7)).isoformat(),
        },
    )
    assert pr.status_code == 201
    pr_id = pr.get_json()["id"]

    # Upload válido de exame (PNG)
    upload = client.post(
        f"/api/prontuarios/{pr_id}/exames",
        data={
            "arquivo": (io.BytesIO(b"\x89PNG\r\n\x1a\nfakeimage"), "hemograma_thor.png"),
            "descricao": "Hemograma completo",
        },
        content_type="multipart/form-data",
    )
    assert upload.status_code == 201
    assert upload.get_json()["url"].startswith("/uploads/")

    # Extensão proibida (.exe) é bloqueada (ISO 25010 Segurança)
    blocked = client.post(
        f"/api/prontuarios/{pr_id}/exames",
        data={"arquivo": (io.BytesIO(b"MZ"), "malicioso.exe")},
        content_type="multipart/form-data",
    )
    assert blocked.status_code == 400

    # Histórico retorna prontuário com anexo
    hist = client.get("/api/pets/1/prontuarios").get_json()
    matching = [item for item in hist["prontuarios"] if item["id"] == pr_id]
    assert len(matching) == 1
    assert len(matching[0]["exames"]) == 1


def test_us04_estoque_alertas_and_saldo_nao_negativo(client):
    res = client.get("/api/estoque").get_json()
    assert res["resumo"]["vencidos"] >= 1
    assert res["resumo"]["vencimento_proximo"] >= 1
    assert res["resumo"]["estoque_baixo"] >= 1

    # Cria item e testa movimentação entrada/saída
    novo = client.post(
        "/api/estoque",
        json={
            "nome": "Dipirona Vet 500mg",
            "categoria": "Analgésico",
            "lote": "LOTE-DIP-2026",
            "quantidade": 5,
            "estoque_minimo": 3,
            "unidade": "frascos",
            "data_validade": (date.today() + timedelta(days=15)).isoformat(),
        },
    ).get_json()
    assert "VENCIMENTO_PROXIMO" in novo["alertas"]

    # Saída maior que saldo -> 400
    invalida = client.post(
        f"/api/estoque/{novo['id']}/movimentacoes",
        json={"tipo": "saida", "quantidade": 10, "motivo": "Teste excesso"},
    )
    assert invalida.status_code == 400

    # Saída válida reduz para baixo estoque
    valida = client.post(
        f"/api/estoque/{novo['id']}/movimentacoes",
        json={"tipo": "saida", "quantidade": 3, "motivo": "Uso clínico"},
    ).get_json()
    assert valida["quantidade"] == 2
    assert "ESTOQUE_BAIXO" in valida["alertas"]


def test_us05_lembretes_pdca_7d_1d_lgpd_idempotency_and_r2_fallback(client):
    # Primeiro disparo simulando queda na API WhatsApp (Risco R2 -> Fallback E-mail)
    run1 = client.post(
        "/api/lembretes/disparar",
        json={"simular_falha_whatsapp": True},
    )
    assert run1.status_code == 200
    payload1 = run1.get_json()
    assert payload1["total_processados"] >= 3

    statuses = {item["status"] for item in payload1["processados"]}
    # Tutores com LGPD recebem FALLBACK_EMAIL quando WhatsApp falha (R2)
    assert "FALLBACK_EMAIL" in statuses
    # Tutor sem consentimento LGPD (Roberto Alves / Rex) é bloqueado
    assert "BLOQUEADO_LGPD" in statuses

    # Segundo disparo no mesmo dia -> idempotência (zero spam duplicado)
    run2 = client.post(
        "/api/lembretes/disparar",
        json={"simular_falha_whatsapp": False},
    ).get_json()
    assert run2["total_processados"] == 0
    assert run2["ignorados_duplicados"] >= 3


def test_task58_kpis_and_onboarding_r1(client):
    kpis = client.get("/api/kpis").get_json()
    assert kpis["qualidade_iso25010"]["atende_meta_agendamento"] is True
    assert kpis["qualidade_iso25010"]["vulnerabilidades_criticas"] == 0
    assert kpis["evm_referencia_projeto"]["bac"] == 65000.0
    assert len(kpis["onboarding"]["passos"]) == 3

    # Concluir todos os passos de onboarding -> 100% (>= meta 95%)
    for code in ("tutor_pet", "agendamento", "prontuario"):
        r = client.put(f"/api/onboarding/{code}", json={"concluido": True})
        assert r.status_code == 200

    kpis_after = client.get("/api/kpis").get_json()
    assert kpis_after["onboarding"]["percentual"] == 100.0


def test_cr01_importacao_preview_rollback_and_commit(client):
    # 1. CSV com erro na linha 3 -> preview acusa erro e confirmação faz ROLLBACK total (R3)
    bad_csv = (
        "tutor_nome,tutor_telefone,tutor_email,consentimento_lgpd,pet_nome,pet_especie,pet_raca,ficha_legada_ref\n"
        "Valido Um,(88) 91111-2222,valido.um@email.com,sim,Toby,Cão,Beagle,F-01\n"
        "Invalido Dois,(88) 93333-4444,email-sem-arroba,sim,Bidu,Cão,SRD,F-02\n"
    )
    prev_bad = client.post("/api/importacao/preview", json={"csv_text": bad_csv}).get_json()
    assert prev_bad["validas"] == 1
    assert prev_bad["com_erro"] == 1
    assert prev_bad["pode_importar"] is False

    confirm_bad = client.post(
        "/api/importacao/confirmar",
        json={"csv_text": bad_csv, "arquivo_nome": "lote_erro.csv"},
    )
    assert confirm_bad.status_code == 400
    # Confirma que "Valido Um" NÃO foi gravado (atomicidade / rollback R3)
    assert client.get("/api/tutores?q=Valido Um").get_json() == []

    # 2. CSV 100% válido -> importa tutores, pets e prontuários legados
    good_csv = client.get("/api/importacao/modelo").data.decode("utf-8")
    prev_good = client.post("/api/importacao/preview", json={"csv_text": good_csv}).get_json()
    assert prev_good["pode_importar"] is True
    assert prev_good["validas"] == 2

    confirm_good = client.post(
        "/api/importacao/confirmar",
        json={"csv_text": good_csv, "arquivo_nome": "modelo_vetsys_cr01.csv"},
    )
    assert confirm_good.status_code == 201
    assert confirm_good.get_json()["importados"] == 2

    # Histórico de importações registra o ROLLBACK e a CONCLUIDA
    logs = client.get("/api/importacao/historico").get_json()
    assert any(l["status"] == "ROLLBACK" for l in logs)
    assert any(l["status"] == "CONCLUIDA" for l in logs)


def test_integrated_clinical_flow_pet_edit_pep_completes_appointment_and_stock_history(client):
    # Editar pet existente
    edited = client.put(
        "/api/pets/1",
        json={"peso_kg": 31.2, "alergias": "Sensibilidade a penicilina"},
    )
    assert edited.status_code == 200
    assert edited.get_json()["peso_kg"] == 31.2

    # Criar agendamento e concluir automaticamente ao registrar o prontuário vinculado
    slot = (date.today() + timedelta(days=4)).isoformat() + "T10:00"
    ag = client.post(
        "/api/agendamentos",
        json={"pet_id": 1, "veterinario_id": 1, "tipo": "consulta", "data_hora_inicio": slot},
    ).get_json()
    assert ag["status"] == "agendado"

    pr = client.post(
        "/api/pets/1/prontuarios",
        json={
            "veterinario_id": 1,
            "agendamento_id": ag["id"],
            "queixa_motivo": "Avaliação de pele",
            "conduta_prescricao": "Hidratação tópica por 10 dias.",
            "concluir_agendamento": True,
        },
    )
    assert pr.status_code == 201
    updated_ags = client.get("/api/agendamentos").get_json()
    found = next(a for a in updated_ags if a["id"] == ag["id"])
    assert found["status"] == "concluido"

    # Movimentar estoque e consultar histórico do item
    client.post(
        "/api/estoque/1/movimentacoes",
        json={"tipo": "saida", "quantidade": 1, "motivo": "Aplicação em consulta"},
    )
    movs = client.get("/api/estoque/1/movimentacoes")
    assert movs.status_code == 200
    assert len(movs.get_json()) >= 1

