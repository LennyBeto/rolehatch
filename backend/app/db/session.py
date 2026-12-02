# backend/app/db/session.py
from sqlalchemy.engine import make_url
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

database_url = make_url(settings.database_url)
connect_args: dict[str, int | str] = {}
if database_url.get_backend_name() == "postgresql":
    connect_args["connect_timeout"] = settings.db_connect_timeout
    if database_url.host and (
        database_url.host.endswith(".supabase.co")
        or database_url.host.endswith(".pooler.supabase.com")
    ):
        connect_args["sslmode"] = "require"

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_size=settings.db_pool_size,
    max_overflow=settings.db_max_overflow,
    pool_timeout=settings.db_pool_timeout,
    pool_recycle=1800,
    connect_args=connect_args,
    hide_parameters=True,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()