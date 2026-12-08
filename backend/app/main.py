from __future__ import annotations

from pathlib import Path

from flask import Flask, send_from_directory
from flask_cors import CORS

from app.config import DEFAULT_DB_PATH, FRONTEND_DIST_DIR, UPLOADS_DIR
from app.db.migrations import run_migrations
from app.db.seed import seed_initial_data
from app.routes.api import api_bp


def create_app(
    db_path: Path | str | None = None,
    uploads_dir: Path | str | None = None,
    seed: bool = True,
) -> Flask:
    app = Flask(__name__, static_folder=None)
    CORS(app)

    resolved_db = Path(db_path) if db_path is not None else DEFAULT_DB_PATH
    resolved_uploads = Path(uploads_dir) if uploads_dir is not None else UPLOADS_DIR
    resolved_uploads.mkdir(parents=True, exist_ok=True)

    app.config["DB_PATH"] = resolved_db
    app.config["UPLOADS_DIR"] = resolved_uploads
    app.config["JSON_SORT_KEYS"] = False

    run_migrations(resolved_db)
    if seed:
        seed_initial_data(resolved_db)

    app.register_blueprint(api_bp)

    @app.get("/uploads/<path:filename>")
    def serve_upload(filename: str):
        return send_from_directory(resolved_uploads, filename)

    @app.get("/")
    def serve_index():
        if (FRONTEND_DIST_DIR / "index.html").exists():
            return send_from_directory(FRONTEND_DIST_DIR, "index.html")
        return {
            "app": "VetSys API",
            "status": "running",
            "hint": "Execute 'npm --prefix frontend run build' para servir o frontend Tailwind compilado.",
        }

    @app.get("/<path:path>")
    def serve_frontend(path: str):
        if FRONTEND_DIST_DIR.exists():
            candidate = FRONTEND_DIST_DIR / path
            if candidate.is_file():
                return send_from_directory(FRONTEND_DIST_DIR, path)
            if (FRONTEND_DIST_DIR / "index.html").exists():
                return send_from_directory(FRONTEND_DIST_DIR, "index.html")
        return {"error": "Recurso não encontrado."}, 404

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8000, debug=False)
