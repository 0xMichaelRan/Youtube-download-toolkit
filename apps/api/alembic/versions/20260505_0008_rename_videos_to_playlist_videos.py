"""rename videos table to playlist_videos"""

from alembic import op


revision = "20260505_0008"
down_revision = "20260504_0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.rename_table("videos", "playlist_videos")
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT videos_pkey TO playlist_videos_pkey"
    )
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT videos_playlist_id_fkey TO playlist_videos_playlist_id_fkey"
    )
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT uq_videos_playlist_video_id TO uq_playlist_videos_playlist_video_id"
    )
    op.execute(
        "ALTER INDEX ix_videos_downloaded RENAME TO ix_playlist_videos_downloaded"
    )
    op.execute(
        "ALTER INDEX ix_videos_last_seen_at RENAME TO ix_playlist_videos_last_seen_at"
    )
    op.execute(
        "ALTER INDEX ix_videos_upload_date RENAME TO ix_playlist_videos_upload_date"
    )
    op.execute(
        "ALTER INDEX ix_videos_playlist_id_playlist_index RENAME TO ix_playlist_videos_playlist_id_playlist_index"
    )


def downgrade() -> None:
    op.execute(
        "ALTER INDEX ix_playlist_videos_playlist_id_playlist_index RENAME TO ix_videos_playlist_id_playlist_index"
    )
    op.execute(
        "ALTER INDEX ix_playlist_videos_upload_date RENAME TO ix_videos_upload_date"
    )
    op.execute(
        "ALTER INDEX ix_playlist_videos_last_seen_at RENAME TO ix_videos_last_seen_at"
    )
    op.execute(
        "ALTER INDEX ix_playlist_videos_downloaded RENAME TO ix_videos_downloaded"
    )
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT uq_playlist_videos_playlist_video_id TO uq_videos_playlist_video_id"
    )
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT playlist_videos_playlist_id_fkey TO videos_playlist_id_fkey"
    )
    op.execute(
        "ALTER TABLE playlist_videos RENAME CONSTRAINT playlist_videos_pkey TO videos_pkey"
    )
    op.rename_table("playlist_videos", "videos")
