"""store applicant CVs in object storage

Revision ID: 20261202_cv_storage_path
Revises: 20261125_consolidate_subs
Create Date: 2026-12-02
"""
from alembic import op
import sqlalchemy as sa


revision = "20261202_cv_storage_path"
down_revision = "20261125_consolidate_subs"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "applicant_profiles",
        sa.Column("cv_storage_path", sa.String(length=500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("applicant_profiles", "cv_storage_path")
