from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import AppSettingsRead, AppSettingsUpdate, AppSettingsUpdateResponse
from app.services.app_settings import read_settings, update_media_root

router = APIRouter()


@router.get("", response_model=AppSettingsRead)
def get_app_settings(db: Session = Depends(get_db)) -> AppSettingsRead:
    return read_settings(db)


@router.put("", response_model=AppSettingsUpdateResponse)
def update_app_settings(
    payload: AppSettingsUpdate, db: Session = Depends(get_db)
) -> AppSettingsUpdateResponse:
    try:
        return update_media_root(db, payload.media_root)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
