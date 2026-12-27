FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY scripts/ ./scripts/
COPY data/manifests/ ./data/manifests/
COPY data/development/ ./data/development/
COPY data/test/ ./data/test/

ENV PORT=8000
EXPOSE 8000

CMD ["sh", "-c", "uvicorn scripts.api_server:app --host 0.0.0.0 --port ${PORT:-8000}"]
