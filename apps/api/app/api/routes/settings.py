from fastapi import APIRouter, Depends, HTTPException, status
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
    update_media_root,
)
from app.services.folder_picker import FolderPickerError, pick_directory

router = APIRouter()


@router.get("", response_model=AppSettingsRead)
def get_app_settings(db: Session = Depends(get_db)) -> AppSettingsRead:
    return read_settings(db)


@router.put("", response_model=AppSettingsRead)
def update_app_settings(payload: AppSettingsUpdate, db: Session = Depends(get_db)) -> AppSettingsRead:
    try:
        return update_media_root(db, payload.media_root)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/pick-folder", response_model=AppSettingsPickFolderResponse)
def pick_app_settings_folder(db: Session = Depends(get_db)) -> AppSettingsPickFolderResponse:
    current_media_root = read_settings(db).media_root
    try:
        selected_path = pick_directory(
            initial_path=current_media_root,
            prompt_text="Select media root folder",
        )
    except FolderPickerError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc

    return AppSettingsPickFolderResponse(selected_path=selected_path)


@router.get("/sync", response_model=AppSettingsSyncRead)
def get_settings_sync(db: Session = Depends(get_db)) -> AppSettingsSyncRead:
    return read_sync_stats(db)


@router.post("/sync", response_model=AppSettingsSyncResponse)
def sync_app_settings(db: Session = Depends(get_db)) -> AppSettingsSyncResponse:
    return sync_media_root(db)
