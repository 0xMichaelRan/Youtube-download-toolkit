import logging
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Channel, ChannelVideo
from app.services.app_settings import get_default_cookies_browser
from app.services.playlists import build_folder_path, slugify_folder_name
from app.services.ytdlp import VideoSnapshot, download_video
from app.services.activity import activity_registry

logger = logging.getLogger(__name__)


CHANNELS_ROOT_FOLDER = "Channels"


def _build_channel_folder_path(db: Session, folder_name: str) -> str:
    return build_folder_path(folder_name, db=db, root_folder=CHANNELS_ROOT_FOLDER)


def _resolve_unique_channel_folder_name(
    db: Session,
    preferred_name: str,
    exclude_channel_id: UUID | None = None,
    current_path: str | None = None,
) -> str:
    base_name = slugify_folder_name(preferred_name)
    suffix = 1

    while True:
        candidate = base_name if suffix == 1 else f"{base_name}-{suffix}"
        candidate_path = _build_channel_folder_path(db, candidate)

        folder_name_query = select(Channel).where(Channel.folder_name == candidate)
        folder_path_query = select(Channel).where(Channel.folder_path == candidate_path)
        if exclude_channel_id:
            folder_name_query = folder_name_query.where(
                Channel.id != exclude_channel_id
            )
            folder_path_query = folder_path_query.where(
                Channel.id != exclude_channel_id
            )

        existing_channel = db.scalar(folder_name_query)
        path_conflict = db.scalar(folder_path_query)
        filesystem_conflict = (
            Path(candidate_path).exists() and candidate_path != current_path
        )

        if not existing_channel and not path_conflict and not filesystem_conflict:
            return candidate

        suffix += 1


def list_channels(db: Session) -> list[Channel]:
    return db.scalars(select(Channel).order_by(Channel.created_at.desc())).all()


def list_channel_videos(db: Session, channel_id: UUID) -> list[ChannelVideo]:
    return db.scalars(
        select(ChannelVideo)
        .where(ChannelVideo.channel_id == channel_id)
        .order_by(ChannelVideo.created_at.desc())
    ).all()


def upsert_channel_for_video(db: Session, snapshot: VideoSnapshot) -> Channel:
    source_url = snapshot.channel_url or snapshot.webpage_url
    channel = db.scalar(select(Channel).where(Channel.source_url == source_url))
    if channel is None and snapshot.channel_id:
        channel = db.scalar(
            select(Channel).where(Channel.channel_id == snapshot.channel_id)
        )

    title = snapshot.channel or "YouTube Channel"
    if channel is None:
        folder_name = _resolve_unique_channel_folder_name(db, title)
        channel = Channel(
            source_url=source_url,
            channel_id=snapshot.channel_id,
            title=title,
            folder_name=folder_name,
            folder_path=_build_channel_folder_path(db, folder_name),
            active=True,
        )
        db.add(channel)
        db.flush()
    else:
        channel.channel_id = snapshot.channel_id or channel.channel_id
        channel.title = title
        channel.source_url = source_url
        target_folder_path = _build_channel_folder_path(db, channel.folder_name)
        if channel.folder_path != target_folder_path:
            channel.folder_path = target_folder_path

    return channel


def upsert_channel_video(
    db: Session, channel: Channel, snapshot: VideoSnapshot
) -> ChannelVideo:
    video = db.scalar(
        select(ChannelVideo).where(
            ChannelVideo.channel_id == channel.id,
            ChannelVideo.video_id == snapshot.video_id,
        )
    )
    if video is None:
        video = ChannelVideo(channel_id=channel.id, video_id=snapshot.video_id)
        db.add(video)

    video.title = snapshot.title
    video.upload_date = (
        snapshot.upload_date.date() if snapshot.upload_date else video.upload_date
    )
    video.duration_seconds = snapshot.duration_seconds
    video.webpage_url = snapshot.webpage_url
    video.thumbnail_url = snapshot.thumbnail_url
    video.metadata_json = snapshot.metadata_json
    return video


def download_channel_video(
    db: Session,
    channel: Channel,
    video: ChannelVideo,
    resolution_limit: int | None = None,
    cookies_browser: str | None = None,
    output_format: str = "mp4",
) -> tuple[int, int]:
    output_dir = Path(channel.folder_path)
    output_dir.mkdir(parents=True, exist_ok=True)
    output_template = str(output_dir / "%(upload_date)s %(title)s.%(ext)s")
    resolved_cookies_browser = cookies_browser or get_default_cookies_browser(db)
    activity_registry.start(
        operation="download",
        message=f"Downloading {video.title}",
        cookies_browser=resolved_cookies_browser,
        items_total=1,
    )
    logger.info(
        "Starting channel video download title=%s cookies_browser=%s resolution_limit=%s format=%s output_dir=%s",
        video.title,
        resolved_cookies_browser,
        resolution_limit,
        output_format,
        output_dir,
    )

    def handle_progress(progress: str) -> None:
        logger.info(
            "Channel video download progress title=%s cookies_browser=%s progress=%s",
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
            "Channel video download failed title=%s cookies_browser=%s",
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
    channel.last_downloaded_at = datetime.now(UTC)
    db.commit()
    logger.info(
        "Channel video download complete title=%s cookies_browser=%s local_path=%s",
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
