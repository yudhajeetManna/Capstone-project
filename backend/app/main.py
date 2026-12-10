"""FastAPI application entry point."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import admin, auth, dashboard, profiles, recommendations, saved, schemes
from app.core.config import settings
from app.database.session import init_db

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("udyamsetu")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    log.info("Database initialised (%s)", settings.DATABASE_URL.split("://")[0])
    yield


app = FastAPI(
    title=settings.APP_NAME, version=settings.APP_VERSION, lifespan=lifespan,
    description="Explainable hybrid ML-based government scheme recommendation and eligibility assessment for "
                "entrepreneurs. Relevance scores are not approval probabilities.",
)

app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

for r in (auth.router, profiles.router, schemes.router, recommendations.router, saved.router,
          saved.feedback_router, dashboard.router, admin.router):
    app.include_router(r)


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    log.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION,
            "model_version": settings.MODEL_VERSION}
