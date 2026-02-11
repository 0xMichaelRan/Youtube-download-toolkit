from pydantic import BaseModel, Field

from app.schemas.library import LibraryRescanResponse


class AppSettingsRead(BaseModel):
    media_root: str


class AppSettingsUpdate(BaseModel):
    media_root: str = Field(min_length=1)


class AppSettingsUpdateResponse(AppSettingsRead):
    library_rescan: LibraryRescanResponse
