"""rename authors tables to channels"""

from alembic import op
import sqlalchemy as sa

revision = "20260504_0007"
down_revision = "20260503_0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.rename_table("authors", "channels")
    op.rename_table("author_videos", "channel_videos")
    op.alter_column(
        "channel_videos",
        "author_id",
        new_column_name="channel_id",
        existing_type=sa.Uuid(),
    )
    op.execute("ALTER INDEX ix_authors_active RENAME TO ix_channels_active")
    op.execute(
        "ALTER INDEX ix_author_videos_downloaded RENAME TO ix_channel_videos_downloaded"
    )


def downgrade() -> None:
    op.execute(
        "ALTER INDEX ix_channel_videos_downloaded RENAME TO ix_author_videos_downloaded"
    )
    op.execute("ALTER INDEX ix_channels_active RENAME TO ix_authors_active")
    op.alter_column(
        "channel_videos",
        "channel_id",
        new_column_name="author_id",
        existing_type=sa.Uuid(),
    )
    op.rename_table("channel_videos", "author_videos")
    op.rename_table("channels", "authors")
