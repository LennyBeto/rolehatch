"""add company profile fields

Revision ID: 20261125_company_fields
Revises: 20261118_job_regions_v2
Create Date: 2026-11-25

"""
from alembic import op
import sqlalchemy as sa


revision = "20261125_company_fields"
down_revision = "20261118_job_regions_v2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("companies", sa.Column("slug", sa.String(length=80), nullable=True))
    op.add_column("companies", sa.Column("about", sa.Text(), nullable=True))
    op.add_column("companies", sa.Column("website", sa.String(length=300), nullable=True))
    op.add_column("companies", sa.Column("logo_url", sa.String(length=500), nullable=True))
    op.create_index("ix_companies_slug", "companies", ["slug"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_companies_slug", table_name="companies")
    op.drop_column("companies", "logo_url")
    op.drop_column("companies", "website")
    op.drop_column("companies", "about")
    op.drop_column("companies", "slug")
