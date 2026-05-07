from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import AppSettingsSyncResponse
from app.services.app_settings import sync_media_root

router = APIRouter()


@router.post("/rescan", response_model=AppSettingsSyncResponse)
def rescan_library_route(db: Session = Depends(get_db)) -> AppSettingsSyncResponse:
    return sync_media_root(db)
