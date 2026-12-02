"""repair missing company profile fields

Revision ID: 20261203_company_fields
Revises: 20261202_cv_storage_path
Create Date: 2026-12-03

"""
from alembic import op
import sqlalchemy as sa


revision = "20261203_company_fields"
down_revision = "20261202_cv_storage_path"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_columns = {column["name"] for column in inspector.get_columns("companies")}
    company_fields = (
        ("slug", sa.String(length=80)),
        ("about", sa.Text()),
        ("website", sa.String(length=300)),
        ("logo_url", sa.String(length=500)),
    )

    for name, column_type in company_fields:
        if name not in existing_columns:
            op.add_column("companies", sa.Column(name, column_type, nullable=True))

    inspector = sa.inspect(bind)
    has_unique_slug_index = any(
        index.get("unique") and index.get("column_names") == ["slug"]
        for index in inspector.get_indexes("companies")
    )
    if not has_unique_slug_index:
        op.create_index("ix_companies_slug", "companies", ["slug"], unique=True)


def downgrade() -> None:
    # These fields belong to the already-applied parent migration; dropping them would undo it.
    pass
