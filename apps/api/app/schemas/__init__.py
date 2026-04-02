"""API schemas."""

from app.schemas.activity import ActivityRead
from app.schemas.library import LibraryRescanResponse
from app.schemas.settings import (
    AppSettingsRead,
    AppSettingsPickFolderResponse,
    AppSettingsSyncRead,
    AppSettingsSyncResponse,
    AppSettingsUpdate,
)
from app.schemas.playlist import (
    PlaylistCreate,
    PlaylistListResponse,
    PlaylistRead,
    PlaylistUpdate,
)
from app.schemas.channel import (
    ChannelListResponse,
    ChannelRead,
    ChannelVideoListResponse,
    ChannelVideoRead,
)
from app.schemas.playlist_video import PlaylistVideoListResponse, PlaylistVideoRead

__all__ = [
    "ActivityRead",
    "LibraryRescanResponse",
    "AppSettingsRead",
    "AppSettingsPickFolderResponse",
    "AppSettingsSyncRead",
    "AppSettingsSyncResponse",
    "AppSettingsUpdate",
    "PlaylistCreate",
    "PlaylistListResponse",
    "PlaylistRead",
    "PlaylistUpdate",
    "ChannelListResponse",
    "ChannelRead",
    "ChannelVideoListResponse",
    "ChannelVideoRead",
    "PlaylistVideoListResponse",
    "PlaylistVideoRead",
]
