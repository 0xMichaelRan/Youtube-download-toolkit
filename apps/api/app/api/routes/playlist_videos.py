from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import PlaylistVideo
from app.schemas import PlaylistVideoListResponse, PlaylistVideoRead
from app.services.playlists import list_playlist_videos

router = APIRouter()


@router.get("", response_model=PlaylistVideoListResponse)
def list_playlist_videos_route(
    playlist_id: UUID | None = None, db: Session = Depends(get_db)
) -> PlaylistVideoListResponse:
    if playlist_id is not None:
        videos = list_playlist_videos(db, playlist_id)
    else:
        videos = db.scalars(
            select(PlaylistVideo).order_by(PlaylistVideo.created_at.desc())
        ).all()

    return PlaylistVideoListResponse(
        items=[PlaylistVideoRead.model_validate(video) for video in videos]
    )
