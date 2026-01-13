from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class AuthorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    source_url: str
    channel_id: str | None
    title: str
    folder_name: str
    folder_path: str
    active: bool
    last_downloaded_at: datetime | None
    created_at: datetime
    updated_at: datetime


class AuthorVideoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    author_id: UUID
    video_id: str
    title: str
    upload_date: date | None
    duration_seconds: int | None
    webpage_url: str
    thumbnail_url: str | None
    local_path: str | None
    downloaded: bool
    download_error: str | None
    downloaded_at: datetime | None
    metadata_json: dict
    created_at: datetime
    updated_at: datetime


class AuthorListResponse(BaseModel):
    items: list[AuthorRead]


class AuthorVideoListResponse(BaseModel):
    items: list[AuthorVideoRead]
