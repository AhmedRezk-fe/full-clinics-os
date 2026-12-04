# CLADE AI service — Python 3.12 FastAPI. Internal only: the NestJS
# backend is its only caller; the frontend never calls it directly.
FROM python:3.12-slim AS run
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py ./
RUN useradd -m -u 10001 clade && chown -R clade:clade /app
USER clade
EXPOSE 8001
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
