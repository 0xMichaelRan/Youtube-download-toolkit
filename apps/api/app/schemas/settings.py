from datetime import datetime

from pydantic import BaseModel, Field


class AppSettingsRead(BaseModel):
    media_root: str
    default_cookies_browser: str | None = None
    updated_at: datetime | None = None


class AppSettingsUpdate(BaseModel):
    media_root: str = Field(min_length=1)
    default_cookies_browser: str | None = None


class AppSettingsPickFolderResponse(BaseModel):
    selected_path: str | None


class AppSettingsSyncRead(BaseModel):
    playlists_present: int
    channels_present: int
    playlist_videos_present: int
    last_synced_at: datetime | None = None


class AppSettingsSyncResponse(AppSettingsSyncRead):
    matched_videos: int
    relinked_videos: int
    missing_videos: int
    unchanged_videos: int
