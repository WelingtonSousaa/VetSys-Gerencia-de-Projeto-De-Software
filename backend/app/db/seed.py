from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path

from app.db.connection import db_session


def seed_initial_data(db_path: Path | str | None = None) -> None:
    """Popula dados realistas da clínica VetSys caso o banco esteja vazio."""
    with db_session(db_path) as conn:
        existing_vets = conn.execute("SELECT COUNT(*) FROM veterinarios").fetchone()[0]
        if existing_vets > 0:
            return

        # 1. Veterinários
        vets = [
            ("Dra. Mariana Costa", "CRMV-CE 4120", "Clínica Geral e Vacinação"),
            ("Dr. Rafael Mendes", "CRMV-CE 5893", "Cirurgia e Ortopedia"),
            ("Dra. Camila Rocha", "CRMV-CE 6301", "Dermatologia e Felinos"),
        ]
        conn.executemany(
            "INSERT INTO veterinarios (nome, crmv, especialidade) VALUES (?, ?, ?)",
            vets,
        )

        # 2. Tutores (incluindo um sem consentimento LGPD para demonstrar bloqueio em RF03)
        now_iso = datetime.now().isoformat(timespec="seconds")
        tutores = [
            ("Ana Paula Ferreira", "(88) 99214-3310", "ana.ferreira@email.com", "123.456.789-01", 1, now_iso),
            ("Carlos Eduardo Lima", "(88) 99812-7745", "carlos.lima@email.com", "234.567.890-12", 1, now_iso),
            ("Juliana Martins", "(88) 99105-8821", "juliana.martins@email.com", "345.678.901-23", 1, now_iso),
            ("Roberto Alves", "(88) 99744-1902", "roberto.alves@email.com", "456.789.012-34", 0, None),
        ]
        conn.executemany(
            """
            INSERT INTO tutores (nome, telefone, email, cpf, consentimento_lgpd, consentimento_em)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            tutores,
        )

        # 3. Pets (relação 1:N — Ana Paula possui 2 pets)
        pets = [
            (1, "Thor", "Cão", "Golden Retriever", 3.5, 29.4, "Nenhuma conhecida"),
            (1, "Luna", "Gato", "Siamês", 2.0, 4.1, "Alergia a dipirona"),
            (2, "Bob", "Cão", "SRD", 6.0, 14.8, "Picada de pulga"),
            (3, "Mia", "Gato", "Persa", 4.0, 3.9, "Nenhuma conhecida"),
            (4, "Rex", "Cão", "Pastor Alemão", 5.0, 33.0, "Nenhuma conhecida"),
        ]
        conn.executemany(
            """
            INSERT INTO pets (tutor_id, nome, especie, raca, idade_anos, peso_kg, alergias)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            pets,
        )

        today = date.today()
        d_today = today.isoformat()
        d_tomorrow = (today + timedelta(days=1)).isoformat()
        d_plus7 = (today + timedelta(days=7)).isoformat()

        # 4. Agendamentos (consulta, cirurgia, retorno — incluindo consultas em +1d e +7d para RF03)
        agendamentos = [
            (1, 1, "consulta", f"{d_today}T09:00", 30, "concluido", "Check-up anual e reforço vacinal", 22.0),
            (2, 3, "retorno", f"{d_today}T10:30", 30, "agendado", "Avaliação dermatológica pós-tratamento", 18.5),
            (3, 2, "cirurgia", f"{d_today}T14:00", 60, "agendado", "Procedimento ortopédico eletivo", 31.0),
            (4, 1, "consulta", f"{d_tomorrow}T09:30", 30, "agendado", "Consulta preventiva — janela 1 dia", 24.0),
            (5, 1, "retorno", f"{d_plus7}T11:00", 30, "agendado", "Retorno clínico — janela 7 dias", 20.0),
        ]
        conn.executemany(
            """
            INSERT INTO agendamentos
                (pet_id, veterinario_id, tipo, data_hora_inicio, duracao_min, status, observacoes, tempo_cadastro_seg)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            agendamentos,
        )

        # 5. Prontuários (com vacinas vencendo em +1d e +7d para o motor RF03)
        prontuarios = [
            (
                1,
                1,
                1,
                "Check-up geral e atualização de carteira vacinal",
                "Paciente saudável, mucosas normocoradas",
                "Aplicar V10 reforço e manter vermifugação trimestral.",
                29.4,
                "Vacina V10 (Polivalente)",
                d_plus7,
                "",
            ),
            (
                2,
                3,
                None,
                "Prurido em região cervical há 4 dias",
                "Dermatite alérgica leve",
                "Shampoo hipoalergênico 2x/semana e retorno em 15 dias.",
                4.1,
                "Vacina Antirrábica",
                d_tomorrow,
                "FICHA-PAPEL-2025-088",
            ),
            (
                3,
                2,
                None,
                "Claudicação em membro posterior direito",
                "Suspeita de lesão ligamentar",
                "Solicitado raio-X ortopédico e repouso relativo.",
                14.8,
                "",
                "",
                "",
            ),
        ]
        conn.executemany(
            """
            INSERT INTO prontuarios
                (pet_id, veterinario_id, agendamento_id, queixa_motivo, diagnostico,
                 conduta_prescricao, peso_consulta_kg, vacina_nome, vacina_proxima_dose, ficha_legada_ref)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            prontuarios,
        )

        # 6. Estoque de Medicamentos e Insumos (com casos normais, vencimento próximo, vencido e baixo estoque)
        estoque = [
            ("Vacina V10 Polivalente", "Vacina", "LOTE-V10-2026A", 18, 10, "doses", (today + timedelta(days=120)).isoformat()),
            ("Vacina Antirrábica", "Vacina", "LOTE-RAB-2026B", 4, 8, "doses", (today + timedelta(days=20)).isoformat()),
            ("Amoxicilina + Clavulanato 250mg", "Antibiótico", "LOTE-AMX-991", 25, 10, "cx", (today + timedelta(days=12)).isoformat()),
            ("Meloxicam Vet 2mg", "Anti-inflamatório", "LOTE-MLX-402", 2, 6, "cx", (today + timedelta(days=90)).isoformat()),
            ("Vermífugo Amplo Espectro", "Antiparasitário", "LOTE-VRM-118", 3, 5, "cx", (today - timedelta(days=5)).isoformat()),
        ]
        conn.executemany(
            """
            INSERT INTO estoque_itens
                (nome, categoria, lote, quantidade, estoque_minimo, unidade, data_validade)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            estoque,
        )
