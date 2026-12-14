from fastapi import FastAPI

from app.routers import admin, interviews, questions, reports, scoring

app = FastAPI(title="Interview Assistant API")

app.include_router(questions.router, prefix="/questions", tags=["questions"])
app.include_router(interviews.router, prefix="/interviews", tags=["interviews"])
app.include_router(scoring.router, prefix="/scoring", tags=["scoring"])
app.include_router(admin.router, prefix="/admin", tags=["admin"])
app.include_router(reports.router, prefix="/reports", tags=["reports"])


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
