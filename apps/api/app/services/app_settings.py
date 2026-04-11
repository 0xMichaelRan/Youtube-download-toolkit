from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import AppSetting, Channel, Playlist
from app.schemas import AppSettingsRead, AppSettingsSyncRead, AppSettingsSyncResponse
from app.services.library import (
    LibraryRescanResult,
    VIDEO_FILE_EXTENSIONS,
    relink_channel_videos,
    rescan_library,
)

MEDIA_ROOT_SETTING_NAME = "media_root"
PLAYLISTS_ROOT_FOLDER = "Playlists"
CHANNELS_ROOT_FOLDER = "Channels"


def get_media_root(db: Session | None = None) -> str:
    if db is None:
        return settings.resolved_media_root()

    setting = db.get(AppSetting, MEDIA_ROOT_SETTING_NAME)
    if setting is None or not setting.value.strip():
        return settings.resolved_media_root()
    return str(Path(setting.value.strip()).expanduser())


def read_settings(db: Session | None = None) -> AppSettingsRead:
    media_root = get_media_root(db)
    updated_at = None
    if db is not None:
        setting = db.get(AppSetting, MEDIA_ROOT_SETTING_NAME)
        updated_at = setting.updated_at if setting is not None else None

    return AppSettingsRead(media_root=media_root, updated_at=updated_at)


def read_sync_stats(db: Session | None = None) -> AppSettingsSyncRead:
    media_root = get_media_root(db)
    return _collect_media_root_stats(
        media_root, last_synced_at=_read_last_synced_at(db)
    )


def sync_media_root(db: Session) -> AppSettingsSyncResponse:
    media_root = get_media_root(db)

    _align_folder_paths(db, media_root)
    _write_last_synced_at(db)
    db.commit()

    playlist_result = rescan_library(db)
    channel_result = _relink_channel_library(db)
    stats = _collect_media_root_stats(
        media_root, last_synced_at=_read_last_synced_at(db)
    )

    return AppSettingsSyncResponse(
        **stats.model_dump(),
        matched_videos=playlist_result.matched_local_videos
        + channel_result.matched_local_videos,
        relinked_videos=playlist_result.relinked_videos
        + channel_result.relinked_videos,
        missing_videos=playlist_result.missing_videos + channel_result.missing_videos,
        unchanged_videos=playlist_result.unchanged_videos
        + channel_result.unchanged_videos,
    )


def update_media_root(db: Session, media_root: str) -> AppSettingsRead:
    cleaned_media_root = media_root.strip()
    if not cleaned_media_root:
        raise ValueError("Media root cannot be empty")

    normalized_media_root = str(Path(cleaned_media_root).expanduser())

    setting = db.get(AppSetting, MEDIA_ROOT_SETTING_NAME)
    if setting is None:
        setting = AppSetting(name=MEDIA_ROOT_SETTING_NAME, value=normalized_media_root)
        db.add(setting)
    else:
        setting.value = normalized_media_root

    db.commit()

    return AppSettingsRead(media_root=normalized_media_root)


def _align_folder_paths(db: Session, media_root: str) -> None:
    _align_record_folder_paths(db, media_root, Playlist, PLAYLISTS_ROOT_FOLDER)
    _align_record_folder_paths(db, media_root, Channel, CHANNELS_ROOT_FOLDER)

    db.flush()


def _align_record_folder_paths(
    db: Session,
    media_root: str,
    model: type[Playlist] | type[Channel],
    root_folder: str,
) -> None:
    records = db.scalars(select(model)).all()
    root_path = Path(media_root).joinpath(root_folder)

    for record in records:
        folder_path = root_path.joinpath(record.folder_name)
        folder_path.mkdir(parents=True, exist_ok=True)
        record.folder_path = str(folder_path)


def _collect_media_root_stats(
    media_root: str,
    last_synced_at: datetime | None = None,
) -> AppSettingsSyncRead:
    playlists_root = Path(media_root).joinpath(PLAYLISTS_ROOT_FOLDER)
    channels_root = Path(media_root).joinpath(CHANNELS_ROOT_FOLDER)

    playlists_present = _count_child_directories(playlists_root)
    channels_present = _count_child_directories(channels_root)
    playlist_videos_present = _count_video_files(playlists_root)

    return AppSettingsSyncRead(
        playlists_present=playlists_present,
        channels_present=channels_present,
        playlist_videos_present=playlist_videos_present,
        last_synced_at=last_synced_at,
    )


def _read_last_synced_at(db: Session | None) -> datetime | None:
    if db is None:
        return None

    setting = db.get(AppSetting, "media_root_last_synced_at")
    if setting is None or not setting.value.strip():
        return None

    try:
        return datetime.fromisoformat(setting.value.strip())
    except ValueError:
        return None


def _write_last_synced_at(db: Session) -> None:
    now = datetime.now(timezone.utc).isoformat()
    setting = db.get(AppSetting, "media_root_last_synced_at")
    if setting is None:
        db.add(AppSetting(name="media_root_last_synced_at", value=now))
    else:
        setting.value = now


def _count_child_directories(folder_path: Path) -> int:
    if not folder_path.exists() or not folder_path.is_dir():
        return 0

    return sum(1 for path in folder_path.iterdir() if path.is_dir())


def _count_video_files(folder_path: Path) -> int:
    if not folder_path.exists() or not folder_path.is_dir():
        return 0

    return sum(
        1
        for path in folder_path.rglob("*")
        if path.is_file() and path.suffix.casefold() in VIDEO_FILE_EXTENSIONS
    )


def _relink_channel_library(db: Session) -> LibraryRescanResult:
    channels = db.scalars(select(Channel).order_by(Channel.created_at.asc())).all()
    files_scanned = 0
    relinked_videos = 0
    missing_videos = 0
    unchanged_videos = 0

    for channel in channels:
        result = relink_channel_videos(db, channel)
        files_scanned += result.files_scanned
        relinked_videos += result.relinked_videos
        missing_videos += result.missing_videos
        unchanged_videos += result.unchanged_videos

    db.commit()
    return LibraryRescanResult(
        playlists_scanned=len(channels),
        files_scanned=files_scanned,
        relinked_videos=relinked_videos,
        missing_videos=missing_videos,
        unchanged_videos=unchanged_videos,
        unmatched_local_files=[],
    )
