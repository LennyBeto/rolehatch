"""consolidate employer subscriptions

Revision ID: 20261125_consolidate_subs
Revises: 20261125_company_fields
Create Date: 2026-11-25

"""
from alembic import op
import sqlalchemy as sa


revision = "20261125_consolidate_subs"
down_revision = "20261125_company_fields"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("employer_subscriptions", "email_domain", existing_type=sa.String(length=255), nullable=True)
    op.add_column("employer_subscriptions", sa.Column("company_id", sa.UUID(), nullable=True))
    op.add_column("employer_subscriptions", sa.Column("current_period_start", sa.DateTime(timezone=True), nullable=True))
    op.add_column("employer_subscriptions", sa.Column("payment_reference", sa.String(length=255), nullable=True))
    op.create_foreign_key(
        "fk_employer_subscriptions_company_id_companies",
        "employer_subscriptions",
        "companies",
        ["company_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint(
        "uq_employer_subscriptions_payment_reference",
        "employer_subscriptions",
        ["payment_reference"],
    )
    op.create_index(
        "ix_employer_subs_company_end",
        "employer_subscriptions",
        ["company_id", "current_period_end"],
    )
    op.create_table(
        "employer_plan_actions",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("subscription_id", sa.UUID(), nullable=False),
        sa.Column("job_id", sa.UUID(), nullable=False),
        sa.Column("action", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["subscription_id"], ["employer_subscriptions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["job_id"], ["jobs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_plan_actions_sub_action", "employer_plan_actions", ["subscription_id", "action"])


def downgrade() -> None:
    op.drop_index("ix_plan_actions_sub_action", table_name="employer_plan_actions")
    op.drop_table("employer_plan_actions")
    op.drop_index("ix_employer_subs_company_end", table_name="employer_subscriptions")
    op.drop_constraint("uq_employer_subscriptions_payment_reference", "employer_subscriptions", type_="unique")
    op.drop_constraint("fk_employer_subscriptions_company_id_companies", "employer_subscriptions", type_="foreignkey")
    op.drop_column("employer_subscriptions", "payment_reference")
    op.drop_column("employer_subscriptions", "current_period_start")
    op.drop_column("employer_subscriptions", "company_id")
    op.alter_column("employer_subscriptions", "email_domain", existing_type=sa.String(length=255), nullable=False)
