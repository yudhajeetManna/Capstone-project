"""Promote an existing user to admin, or create an admin account.

    python scripts/create_admin.py --email admin@udyamsetu.local --password <pw> --name "Admin"
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.security import hash_password  # noqa: E402
from app.database.session import SessionLocal, init_db  # noqa: E402
from app.models import User  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--email", required=True)
    ap.add_argument("--password", help="required when creating a new account")
    ap.add_argument("--name", default="Administrator")
    a = ap.parse_args()
    init_db()
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == a.email.lower()).first()
        if user is None:
            if not a.password:
                raise SystemExit("--password is required to create a new admin user")
            user = User(full_name=a.name, email=a.email.lower(), hashed_password=hash_password(a.password), role="admin")
            db.add(user)
            print(f"Created admin {a.email}")
        else:
            user.role = "admin"
            print(f"Promoted {a.email} to admin")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
