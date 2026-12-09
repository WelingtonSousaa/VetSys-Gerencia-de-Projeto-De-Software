# ============================================================================
# Stage 1: Build do Front-end (React + Vite + Tailwind CSS v4)
# ============================================================================
FROM node:22-alpine AS frontend-builder

WORKDIR /build/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build


# ============================================================================
# Stage 2: Runtime Back-end Python (Flask + Gunicorn) servindo API + Front-end
# ============================================================================
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    VETSYS_DB_PATH=/app/backend/data/vetsys.db \
    PORT=8000

WORKDIR /app

# Instala dependências Python do back-end
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copia código do back-end e bundle compilado do front-end
COPY backend/ /app/backend/
COPY --from=frontend-builder /build/frontend/dist /app/frontend/dist

# Cria usuário não-root (Segurança ISO/IEC 25010) e garante permissão em dados/uploads
RUN useradd --create-home --shell /bin/bash vetsys \
    && mkdir -p /app/backend/data /app/backend/uploads \
    && chown -R vetsys:vetsys /app

USER vetsys

EXPOSE 8000

# Monitoramento nativo de saúde (RNF01 — 99,9% SLA)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)" || exit 1

WORKDIR /app/backend

# 1 worker com 4 threads + --preload evita race condition de migrations/locks no SQLite
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "1", "--threads", "4", "--preload", "--access-logfile", "-", "app.main:app"]
