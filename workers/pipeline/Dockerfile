# Event-driven ACA Job: triggered by a Service Bus message, runs
# transcribe -> score -> write back, then exits.
FROM python:3.12-slim

WORKDIR /app
COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY handlers ./handlers
COPY main.py ./

CMD ["python", "main.py"]
