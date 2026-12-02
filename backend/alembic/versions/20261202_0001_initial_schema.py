"""Initial schema with audit attribution columns.

Revision ID: 20261202_0001
Revises:
Create Date: 2026-12-02 00:00:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20261202_0001"
down_revision = None
branch_labels = None
depends_on = None


def _ensure_attribution_columns(inspector: sa.Inspector) -> None:
    for table_name in ("organizations", "contacts", "deals", "activities"):
        existing = {col["name"] for col in inspector.get_columns(table_name)}
        if "added_by" not in existing:
            op.add_column(
                table_name,
                sa.Column(
                    "added_by",
                    sa.String(length=320),
                    nullable=False,
                    server_default="Sample data",
                ),
            )
        if "updated_by" not in existing:
            op.add_column(
                table_name,
                sa.Column(
                    "updated_by",
                    sa.String(length=320),
                    nullable=False,
                    server_default="Sample data",
                ),
            )


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if "organizations" in inspector.get_table_names():
        _ensure_attribution_columns(inspector)
        return

    op.create_table(
        "organizations",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("website", sa.String(length=500)),
        sa.Column("industry", sa.String(length=100)),
        sa.Column("notes", sa.Text()),
        sa.Column("added_by", sa.String(length=320), nullable=False),
        sa.Column("updated_by", sa.String(length=320), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "contacts",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("email", sa.String(length=320)),
        sa.Column("phone", sa.String(length=80)),
        sa.Column("job_title", sa.String(length=150)),
        sa.Column(
            "organization_id",
            sa.String(),
            sa.ForeignKey("organizations.id", ondelete="RESTRICT"),
        ),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("added_by", sa.String(length=320), nullable=False),
        sa.Column("updated_by", sa.String(length=320), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "status IN ('Lead', 'Qualified', 'Customer')",
            name="ck_contacts_status",
        ),
    )

    op.create_table(
        "deals",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column(
            "organization_id",
            sa.String(),
            sa.ForeignKey("organizations.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "main_contact_id",
            sa.String(),
            sa.ForeignKey("contacts.id", ondelete="SET NULL"),
        ),
        sa.Column("stage", sa.String(length=20), nullable=False),
        sa.Column("value_usd", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("probability", sa.Integer(), nullable=False),
        sa.Column("probability_source", sa.String(length=10), nullable=False),
        sa.Column("expected_close_date", sa.Date()),
        sa.Column("actual_close_date", sa.Date()),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("added_by", sa.String(length=320), nullable=False),
        sa.Column("updated_by", sa.String(length=320), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "stage IN ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')",
            name="ck_deals_stage",
        ),
        sa.CheckConstraint("value_usd >= 0", name="ck_deals_value_nonnegative"),
        sa.CheckConstraint(
            "probability BETWEEN 0 AND 100", name="ck_deals_probability"
        ),
        sa.CheckConstraint(
            "probability_source IN ('derived', 'manual')",
            name="ck_deals_probability_source",
        ),
        sa.CheckConstraint("position >= 0", name="ck_deals_position"),
    )
    op.create_index("ix_deals_stage_position", "deals", ["stage", "position"])

    op.create_table(
        "activities",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("type", sa.String(length=10), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("happened_at", sa.DateTime(), nullable=False),
        sa.Column("follow_up_date", sa.Date()),
        sa.Column("done", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("added_by", sa.String(length=320), nullable=False),
        sa.Column("updated_by", sa.String(length=320), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "type IN ('Note', 'Call', 'Email')", name="ck_activities_type"
        ),
    )

    op.create_table(
        "activity_contacts",
        sa.Column(
            "activity_id",
            sa.String(),
            sa.ForeignKey("activities.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "contact_id",
            sa.String(),
            sa.ForeignKey("contacts.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )

    op.create_table(
        "activity_deals",
        sa.Column(
            "activity_id",
            sa.String(),
            sa.ForeignKey("activities.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "deal_id",
            sa.String(),
            sa.ForeignKey("deals.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )

    op.create_table(
        "stage_changes",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column(
            "deal_id",
            sa.String(),
            sa.ForeignKey("deals.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("from_stage", sa.String(length=20), nullable=False),
        sa.Column("to_stage", sa.String(length=20), nullable=False),
        sa.Column("happened_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "from_stage IN ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')",
            name="ck_stage_changes_from_stage",
        ),
        sa.CheckConstraint(
            "to_stage IN ('New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost')",
            name="ck_stage_changes_to_stage",
        ),
    )


def downgrade() -> None:
    op.drop_table("stage_changes")
    op.drop_table("activity_deals")
    op.drop_table("activity_contacts")
    op.drop_table("activities")
    op.drop_index("ix_deals_stage_position", table_name="deals")
    op.drop_table("deals")
    op.drop_table("contacts")
    op.drop_table("organizations")
