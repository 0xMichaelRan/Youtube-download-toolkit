from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import (
    AppSettingsRead,
    AppSettingsPickFolderResponse,
    AppSettingsSyncRead,
    AppSettingsSyncResponse,
    AppSettingsUpdate,
)
from app.services.app_settings import (
    read_settings,
    read_sync_stats,
    sync_media_root,
    update_settings,
)
from app.services.folder_picker import FolderPickerError, open_directory, pick_directory

router = APIRouter()


@router.get("", response_model=AppSettingsRead)
def get_app_settings(db: Session = Depends(get_db)) -> AppSettingsRead:
    return read_settings(db)


@router.put("", response_model=AppSettingsRead)
def update_app_settings(
    payload: AppSettingsUpdate, db: Session = Depends(get_db)
) -> AppSettingsRead:
    try:
        return update_settings(
            db,
            media_root=payload.media_root,
            default_cookies_browser=payload.default_cookies_browser,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc


@router.post("/pick-folder", response_model=AppSettingsPickFolderResponse)
def pick_app_settings_folder(
    db: Session = Depends(get_db),
) -> AppSettingsPickFolderResponse:
    current_media_root = read_settings(db).media_root
    try:
        selected_path = pick_directory(
            initial_path=current_media_root,
            prompt_text="Select media root folder",
        )
    except FolderPickerError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc

    return AppSettingsPickFolderResponse(selected_path=selected_path)


@router.post("/open-folder/{folder_name}", status_code=status.HTTP_204_NO_CONTENT)
def open_app_settings_folder(
    folder_name: Literal["playlists", "channels"],
    db: Session = Depends(get_db),
) -> Response:
    media_root = read_settings(db).media_root
    target_folder = "Playlists" if folder_name == "playlists" else "Channels"

    try:
        open_directory(str(Path(media_root).joinpath(target_folder)))
    except FolderPickerError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/sync", response_model=AppSettingsSyncRead)
def get_settings_sync(db: Session = Depends(get_db)) -> AppSettingsSyncRead:
    return read_sync_stats(db)


@router.post("/sync", response_model=AppSettingsSyncResponse)
def sync_app_settings(db: Session = Depends(get_db)) -> AppSettingsSyncResponse:
    return sync_media_root(db)
