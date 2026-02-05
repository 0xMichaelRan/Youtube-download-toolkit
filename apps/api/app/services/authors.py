import logging
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Author, AuthorVideo
from app.services.playlists import build_folder_path, resolve_unique_folder_name
from app.services.ytdlp import VideoSnapshot, download_video
from app.services.activity import activity_registry

logger = logging.getLogger(__name__)


def list_authors(db: Session) -> list[Author]:
    return db.scalars(select(Author).order_by(Author.created_at.desc())).all()


def list_author_videos(db: Session, author_id: UUID) -> list[AuthorVideo]:
    return db.scalars(
        select(AuthorVideo)
        .where(AuthorVideo.author_id == author_id)
        .order_by(AuthorVideo.created_at.desc())
    ).all()


def upsert_author_for_video(db: Session, snapshot: VideoSnapshot) -> Author:
    source_url = snapshot.channel_url or snapshot.webpage_url
    author = db.scalar(select(Author).where(Author.source_url == source_url))
    if author is None and snapshot.channel_id:
        author = db.scalar(select(Author).where(Author.channel_id == snapshot.channel_id))

    title = snapshot.channel or "YouTube Author"
    if author is None:
        folder_name = resolve_unique_folder_name(db, title)
        author = Author(
            source_url=source_url,
            channel_id=snapshot.channel_id,
            title=title,
            folder_name=folder_name,
            folder_path=build_folder_path(folder_name),
            active=True,
        )
        db.add(author)
        db.flush()
    else:
        author.channel_id = snapshot.channel_id or author.channel_id
        author.title = title
        author.source_url = source_url

    return author


def upsert_author_video(
    db: Session, author: Author, snapshot: VideoSnapshot
) -> AuthorVideo:
    video = db.scalar(
        select(AuthorVideo).where(
            AuthorVideo.author_id == author.id,
            AuthorVideo.video_id == snapshot.video_id,
        )
    )
    if video is None:
        video = AuthorVideo(author_id=author.id, video_id=snapshot.video_id)
        db.add(video)

    video.title = snapshot.title
    video.upload_date = snapshot.upload_date.date() if snapshot.upload_date else video.upload_date
    video.duration_seconds = snapshot.duration_seconds
    video.webpage_url = snapshot.webpage_url
    video.thumbnail_url = snapshot.thumbnail_url
    video.metadata_json = snapshot.metadata_json
    return video


def download_author_video(
    db: Session,
    author: Author,
    video: AuthorVideo,
    resolution_limit: int | None = None,
    cookies_browser: str | None = None,
    playlist_folder_name: str | None = None,
    output_format: str = "mp4",
) -> tuple[int, int]:
    output_dir = Path(author.folder_path)
    if playlist_folder_name:
        output_dir = output_dir / playlist_folder_name
    output_dir.mkdir(parents=True, exist_ok=True)
    output_template = str(output_dir / "%(upload_date)s %(title)s.%(ext)s")
    resolved_cookies_browser = cookies_browser or settings.default_cookies_browser
    activity_registry.start(
        operation="download",
        message=f"Downloading {video.title}",
        cookies_browser=resolved_cookies_browser,
        items_total=1,
    )
    logger.info(
        "Starting author video download title=%s cookies_browser=%s resolution_limit=%s format=%s output_dir=%s",
        video.title,
        resolved_cookies_browser,
        resolution_limit,
        output_format,
        output_dir,
    )

    def handle_progress(progress: str) -> None:
        logger.info(
            "Author video download progress title=%s cookies_browser=%s progress=%s",
            video.title,
            resolved_cookies_browser,
            progress,
        )
        activity_registry.update(
            operation="download",
            video_id=video.id,
            video_title=video.title,
            cookies_browser=resolved_cookies_browser,
            message=f"Downloading {video.title}: {progress}",
            items_completed=0,
        )

    try:
        result = download_video(
            url=video.webpage_url,
            output_template=output_template,
            cookies_browser=resolved_cookies_browser,
            resolution_limit=resolution_limit,
            output_format=output_format,
            progress_callback=handle_progress,
        )
    except Exception as exc:
        video.downloaded = False
        video.local_path = None
        video.download_error = str(exc)
        db.commit()
        logger.exception(
            "Author video download failed title=%s cookies_browser=%s",
            video.title,
            resolved_cookies_browser,
        )
        activity_registry.fail(str(exc), operation="download")
        return 0, 1

    video.local_path = result.local_path
    video.downloaded = True
    video.downloaded_at = datetime.now(UTC)
    if result.upload_date is not None:
        video.upload_date = result.upload_date.date()
    video.download_error = None
    author.last_downloaded_at = datetime.now(UTC)
    db.commit()
    logger.info(
        "Author video download complete title=%s cookies_browser=%s local_path=%s",
        video.title,
        resolved_cookies_browser,
        result.local_path,
    )
    activity_registry.complete(
        operation="download",
        message=f"Downloaded {video.title}",
        items_completed=1,
    )
    return 1, 0
