from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.base import Base
from app.db.session import engine
from app.api.routes import auth, prospects, templates, analytics, integrations, csv_import, gmail
import app.db.models  # noqa: F401


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.on_event("startup")
    def _startup() -> None:
        # MVP: auto-create tables. (Alembic can be added later without breaking API.)
        Base.metadata.create_all(bind=engine)

    app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    app.include_router(prospects.router, prefix="/api/prospects", tags=["prospects"])
    app.include_router(csv_import.router, prefix="/api/import", tags=["import"])
    app.include_router(templates.router, prefix="/api/templates", tags=["templates"])
    app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
    app.include_router(integrations.router, prefix="/api/integrations", tags=["integrations"])
    app.include_router(gmail.router, prefix="/api/integrations/gmail", tags=["gmail"])

    return app


app = create_app()

