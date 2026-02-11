from __future__ import annotations

import logging
import shutil
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import AppSetting, Author, Playlist
from app.schemas import AppSettingsRead, AppSettingsUpdateResponse, LibraryRescanResponse
from app.services.library import relink_author_videos, rescan_library

logger = logging.getLogger(__name__)

MEDIA_ROOT_SETTING_NAME = "media_root"
PLAYLISTS_ROOT_FOLDER = "Playlists"
AUTHORS_ROOT_FOLDER = "Channels"


def get_media_root(db: Session | None = None) -> str:
    if db is None:
        return settings.resolved_media_root()

    setting = db.get(AppSetting, MEDIA_ROOT_SETTING_NAME)
    if setting is None or not setting.value.strip():
        return settings.resolved_media_root()
    return str(Path(setting.value.strip()).expanduser())


def read_settings(db: Session | None = None) -> AppSettingsRead:
    return AppSettingsRead(media_root=get_media_root(db))


def update_media_root(db: Session, media_root: str) -> AppSettingsUpdateResponse:
    cleaned_media_root = media_root.strip()
    if not cleaned_media_root:
        raise ValueError("Media root cannot be empty")

    normalized_media_root = str(Path(cleaned_media_root).expanduser())
    current_media_root = get_media_root(db)

    setting = db.get(AppSetting, MEDIA_ROOT_SETTING_NAME)
    if setting is None:
        setting = AppSetting(name=MEDIA_ROOT_SETTING_NAME, value=normalized_media_root)
        db.add(setting)
    else:
        setting.value = normalized_media_root

    if current_media_root != normalized_media_root:
        _rehome_media_folders(db, normalized_media_root)

    db.commit()

    rescan_result = rescan_library(db)
    _relink_author_library(db)
    return AppSettingsUpdateResponse(
        media_root=normalized_media_root,
        library_rescan=LibraryRescanResponse(
            playlists_scanned=rescan_result.playlists_scanned,
            files_scanned=rescan_result.files_scanned,
            relinked_videos=rescan_result.relinked_videos,
            missing_videos=rescan_result.missing_videos,
            unchanged_videos=rescan_result.unchanged_videos,
        ),
    )


def _rehome_media_folders(db: Session, new_media_root: str) -> None:
    playlists = db.scalars(select(Playlist)).all()
    authors = db.scalars(select(Author)).all()

    for playlist in playlists:
        target_path = str(
            Path(new_media_root).joinpath(PLAYLISTS_ROOT_FOLDER, playlist.folder_name)
        )
        source_path = Path(playlist.folder_path)
        target_folder = Path(target_path)
        if _move_folder(source_path, target_folder) or not source_path.exists() or target_folder.exists():
            playlist.folder_path = target_path

    for author in authors:
        target_path = str(
            Path(new_media_root).joinpath(AUTHORS_ROOT_FOLDER, author.folder_name)
        )
        source_path = Path(author.folder_path)
        target_folder = Path(target_path)
        if _move_folder(source_path, target_folder) or not source_path.exists() or target_folder.exists():
            author.folder_path = target_path

    db.flush()


def _move_folder(source: Path, target: Path) -> bool:
    if source == target:
        return True
    if not source.exists() or target.exists():
        return True

    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        shutil.move(str(source), str(target))
        return True
    except OSError:
        logger.exception("Failed to move media folder from %s to %s", source, target)
        return False


def _relink_author_library(db: Session) -> None:
    for author in db.scalars(select(Author).order_by(Author.created_at.asc())).all():
        relink_author_videos(db, author)
    db.commit()
