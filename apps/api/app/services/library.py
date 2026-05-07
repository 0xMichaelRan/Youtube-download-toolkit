from dataclasses import dataclass, field
from pathlib import Path
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Channel, ChannelVideo, Playlist, PlaylistVideo
from app.services.activity import activity_registry


VIDEO_FILE_EXTENSIONS = {
    ".3gp",
    ".avi",
    ".flv",
    ".m4v",
    ".mkv",
    ".mov",
    ".mp4",
    ".mpeg",
    ".mpg",
    ".webm",
    ".wmv",
}


@dataclass
class LibraryRescanResult:
    playlists_scanned: int = 0
    channels_scanned: int = 0
    folders_created: int = 0
    files_scanned: int = 0
    relinked_videos: int = 0
    missing_videos: int = 0
    unchanged_videos: int = 0
    unmatched_local_files: list[str] = field(default_factory=list)

    @property
    def matched_local_videos(self) -> int:
        return self.relinked_videos + self.unchanged_videos


def rescan_library(db: Session) -> LibraryRescanResult:
    playlists = db.scalars(select(Playlist).order_by(Playlist.created_at.asc())).all()
    channels = db.scalars(select(Channel).order_by(Channel.created_at.asc())).all()
    folders_created = 0
    files_scanned = 0
    relinked_videos = 0
    missing_videos = 0
    unchanged_videos = 0

    total_items = len(playlists) + len(channels)
    activity_registry.start(
        operation="rescan",
        message="Scanning library folders",
        items_total=total_items,
    )
    try:
        item_index = 0
        for playlist in playlists:
            item_index += 1
            activity_registry.update(
                operation="rescan",
                playlist_id=playlist.id,
                playlist_title=playlist.title,
                message=f"Scanning {playlist.title}",
                items_completed=item_index - 1,
            )
            folders_created += _ensure_folder_exists(playlist.folder_path)
            result = relink_playlist_videos(db, playlist)
            files_scanned += result.files_scanned
            relinked_videos += result.relinked_videos
            missing_videos += result.missing_videos
            unchanged_videos += result.unchanged_videos
            activity_registry.update(operation="rescan", items_completed=item_index)

        for channel in channels:
            item_index += 1
            activity_registry.update(
                operation="rescan",
                message=f"Scanning {channel.title}",
                items_completed=item_index - 1,
            )
            folders_created += _ensure_folder_exists(channel.folder_path)
            result = relink_channel_videos(db, channel)
            files_scanned += result.files_scanned
            relinked_videos += result.relinked_videos
            missing_videos += result.missing_videos
            unchanged_videos += result.unchanged_videos
            activity_registry.update(operation="rescan", items_completed=item_index)

        db.commit()
    except Exception as exc:
        activity_registry.fail(str(exc), operation="rescan")
        raise

    activity_registry.complete(
        operation="rescan",
        message=f"Rescanned {len(playlists)} playlists, {len(channels)} channels, {files_scanned} files",
        items_completed=total_items,
    )
    return LibraryRescanResult(
        playlists_scanned=len(playlists),
        channels_scanned=len(channels),
        folders_created=folders_created,
        files_scanned=files_scanned,
        relinked_videos=relinked_videos,
        missing_videos=missing_videos,
        unchanged_videos=unchanged_videos,
        unmatched_local_files=[],
    )


def relink_playlist_videos(db: Session, playlist: Playlist) -> LibraryRescanResult:
    videos = db.scalars(
        select(PlaylistVideo).where(PlaylistVideo.playlist_id == playlist.id)
    ).all()
    result = _relink_videos_in_folder(Path(playlist.folder_path), videos)
    result.playlists_scanned = 1
    return result


def relink_channel_videos(db: Session, channel: Channel) -> LibraryRescanResult:
    videos = db.scalars(
        select(ChannelVideo).where(ChannelVideo.channel_id == channel.id)
    ).all()
    result = _relink_videos_in_folder(Path(channel.folder_path), videos)
    result.channels_scanned = 1
    return result


def _relink_videos_in_folder(
    folder_path: Path, videos: list[PlaylistVideo | ChannelVideo]
) -> LibraryRescanResult:
    folder_files = _collect_playlist_files(folder_path)
    files_by_normalized_stem, files_by_stripped_prefix_stem = _build_normalized_indexes(
        folder_files
    )
    relinked_videos = 0
    missing_videos = 0
    unchanged_videos = 0
    matched_local_paths: set[Path] = set()

    for video in videos:
        matched_path = _match_video_file(
            video, files_by_normalized_stem, files_by_stripped_prefix_stem
        )
        if matched_path is None:
            video.downloaded = False
            video.local_path = None
            missing_videos += 1
            continue

        resolved_match = str(matched_path.resolve())
        is_unchanged = (
            bool(video.local_path)
            and video.downloaded
            and video.download_error is None
            and _paths_equal(video.local_path, resolved_match)
        )
        video.local_path = resolved_match
        video.downloaded = True
        video.download_error = None
        matched_local_paths.add(matched_path.resolve())
        if is_unchanged:
            unchanged_videos += 1
        else:
            relinked_videos += 1

    unmatched_local_files = sorted(
        path.name for path in folder_files if path.resolve() not in matched_local_paths
    )

    return LibraryRescanResult(
        files_scanned=len(folder_files),
        relinked_videos=relinked_videos,
        missing_videos=missing_videos,
        unchanged_videos=unchanged_videos,
        unmatched_local_files=unmatched_local_files,
    )


def _collect_playlist_files(folder_path: Path) -> list[Path]:
    if not folder_path.exists() or not folder_path.is_dir():
        return []

    return sorted(
        path
        for path in folder_path.rglob("*")
        if path.is_file() and path.suffix.casefold() in VIDEO_FILE_EXTENSIONS
    )


def _build_normalized_indexes(
    files: list[Path],
) -> tuple[dict[str, list[Path]], dict[str, list[Path]]]:
    index: dict[str, list[Path]] = {}
    stripped_prefix_index: dict[str, list[Path]] = {}
    for path in files:
        for normalized in _normalized_stem_variants(path.stem):
            index.setdefault(normalized, []).append(path)

        stripped = _strip_leading_date_prefix(path.stem)
        if stripped is None:
            continue

        for stripped_normalized in _normalized_stem_variants(stripped):
            stripped_prefix_index.setdefault(stripped_normalized, []).append(path)
    return index, stripped_prefix_index


def _match_video_file(
    video: PlaylistVideo | ChannelVideo,
    files_by_normalized_stem: dict[str, list[Path]],
    files_by_stripped_prefix_stem: dict[str, list[Path]],
) -> Path | None:
    expected_stems = _normalized_stem_variants(_expected_stem(video))
    if not expected_stems:
        return None

    candidates: list[Path] = []
    for stem in expected_stems:
        candidates.extend(files_by_normalized_stem.get(stem, []))
        candidates.extend(files_by_stripped_prefix_stem.get(stem, []))

    unique_candidates: list[Path] = []
    seen_paths: set[Path] = set()
    for candidate in candidates:
        resolved = candidate.resolve()
        if resolved in seen_paths:
            continue
        seen_paths.add(resolved)
        unique_candidates.append(candidate)

    if len(unique_candidates) == 1:
        return unique_candidates[0]

    return None


def _expected_stem(video: PlaylistVideo | ChannelVideo) -> str:
    if video.upload_date is not None:
        return f"{video.upload_date.strftime('%Y%m%d')} {video.title}"
    return video.title


def _normalize_name(value: str) -> str:
    return "".join(character.casefold() for character in value if character.isalnum())


def _normalized_stem_variants(value: str) -> list[str]:
    variants: list[str] = []

    normalized = _normalize_name(value)
    if normalized:
        variants.append(normalized)

    stripped = _strip_leading_date_prefix(value)
    if stripped is not None:
        stripped_normalized = _normalize_name(stripped)
        if stripped_normalized and stripped_normalized not in variants:
            variants.append(stripped_normalized)

    return variants


def _strip_leading_date_prefix(value: str) -> str | None:
    match = re.match(r"^\s*(\d{8})\s+(.+)$", value)
    if not match:
        return None
    return match.group(2).strip()


def _paths_equal(left: str, right: str) -> bool:
    return Path(left).expanduser().resolve() == Path(right).expanduser().resolve()


def _ensure_folder_exists(folder_path: str) -> int:
    """Create folder if it doesn't exist. Returns 1 if created, 0 if already exists."""
    path = Path(folder_path).expanduser().resolve()
    if path.exists():
        return 0
    path.mkdir(parents=True, exist_ok=True)
    return 1


__all__ = [
    "YtDlpError",
    "LibraryRescanResult",
    "apply_title_folder_name",
    "build_folder_path",
    "folder_assignment_conflicts",
    "list_playlist_videos",
    "prepare_new_playlist_folder",
    "resolve_unique_folder_name",
    "relink_channel_videos",
    "relink_playlist_videos",
    "slugify_folder_name",
    "sync_playlist",
    "rescan_library",
]
