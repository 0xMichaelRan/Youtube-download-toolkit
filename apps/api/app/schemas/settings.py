from pydantic import BaseModel, Field


class AppSettingsRead(BaseModel):
    media_root: str


class AppSettingsUpdate(BaseModel):
    media_root: str = Field(min_length=1)


class AppSettingsSyncRead(BaseModel):
    media_root: str
    playlists_present: int
    channels_present: int
    videos_present: int


class AppSettingsSyncResponse(AppSettingsSyncRead):
    matched_videos: int
    relinked_videos: int
    missing_videos: int
    unchanged_videos: int
