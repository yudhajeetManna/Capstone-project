"""Application configuration.

All runtime settings come from environment variables (or a `.env` file in the
backend directory).  Nothing secret is hard-coded here; the defaults are only
suitable for local development.
"""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]          # .../backend
PROJECT_ROOT = BACKEND_DIR.parent                           # repository root


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"), env_file_encoding="utf-8", extra="ignore"
    )

    APP_NAME: str = "UdyamSetu 2.0 API"
    APP_VERSION: str = "2.0.0"
    ENVIRONMENT: str = "development"

    # Database.  SQLite by default; set DATABASE_URL to a PostgreSQL URL to switch.
    DATABASE_URL: str = f"sqlite:///{BACKEND_DIR / 'udyamsetu.db'}"

    # Authentication
    SECRET_KEY: str = "change-me-in-production-use-a-long-random-string"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12

    # Users whose e-mail is listed here are given the admin role on registration.
    ADMIN_EMAILS: str = "admin@udyamsetu.example"

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Data and model locations (relative paths resolve against the project root)
    DATA_DIR: str = str(PROJECT_ROOT / "data")
    MODEL_DIR: str = str(PROJECT_ROOT / "ml" / "saved_models")
    REPORTS_DIR: str = str(PROJECT_ROOT / "reports")

    # Hybrid ranking weights (documented starting values, not tuned optima)
    HYBRID_WEIGHT_TFIDF: float = 0.45
    HYBRID_WEIGHT_CLASSIFIER: float = 0.35
    HYBRID_WEIGHT_STRUCTURED: float = 0.20

    # Recommendation output
    DEFAULT_TOP_K: int = 10
    MODEL_VERSION: str = "hybrid-v1"

    @field_validator("HYBRID_WEIGHT_TFIDF", "HYBRID_WEIGHT_CLASSIFIER", "HYBRID_WEIGHT_STRUCTURED")
    @classmethod
    def _non_negative(cls, v: float) -> float:
        if v < 0:
            raise ValueError("hybrid weights must be non-negative")
        return v

    @field_validator("DATABASE_URL")
    @classmethod
    def _absolute_sqlite_path(cls, v: str) -> str:
        """Resolve relative SQLite paths against the backend directory so that scripts run from the
        repository root and the API server (run from backend/) always use the same database file."""
        prefix = "sqlite:///"
        if v.startswith(prefix) and not v[len(prefix):].startswith("/") and v != "sqlite:///:memory:":
            rel = v[len(prefix):].lstrip("./")
            return f"{prefix}{BACKEND_DIR / rel}"
        return v

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def admin_email_list(self) -> List[str]:
        return [e.strip().lower() for e in self.ADMIN_EMAILS.split(",") if e.strip()]

    @property
    def hybrid_weights(self) -> dict:
        total = self.HYBRID_WEIGHT_TFIDF + self.HYBRID_WEIGHT_CLASSIFIER + self.HYBRID_WEIGHT_STRUCTURED
        if total <= 0:
            return {"tfidf": 0.45, "classifier": 0.35, "structured": 0.20}
        # Normalise so the weights always sum to 1 even if the operator edits them.
        return {
            "tfidf": self.HYBRID_WEIGHT_TFIDF / total,
            "classifier": self.HYBRID_WEIGHT_CLASSIFIER / total,
            "structured": self.HYBRID_WEIGHT_STRUCTURED / total,
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
