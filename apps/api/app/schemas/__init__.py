"""API schemas."""

from app.schemas.activity import ActivityRead
from app.schemas.library import LibraryRescanResponse
from app.schemas.settings import (
    AppSettingsRead,
    AppSettingsUpdate,
    AppSettingsUpdateResponse,
)
from app.schemas.playlist import (
    PlaylistCreate,
    PlaylistListResponse,
    PlaylistRead,
    PlaylistUpdate,
)
from app.schemas.video import VideoListResponse, VideoRead

__all__ = [
    "ActivityRead",
    "LibraryRescanResponse",
    "AppSettingsRead",
    "AppSettingsUpdate",
    "AppSettingsUpdateResponse",
    "PlaylistCreate",
    "PlaylistListResponse",
    "PlaylistRead",
    "PlaylistUpdate",
    "VideoListResponse",
    "VideoRead",
]
