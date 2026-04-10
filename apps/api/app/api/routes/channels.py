from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Channel
from app.schemas.channel import (
    ChannelListResponse,
    ChannelRead,
    ChannelVideoListResponse,
    ChannelVideoRead,
)
from app.services.channels import list_channel_videos, list_channels

router = APIRouter()


@router.get("", response_model=ChannelListResponse)
def get_channels(db: Session = Depends(get_db)) -> ChannelListResponse:
    return ChannelListResponse(
        items=[ChannelRead.model_validate(channel) for channel in list_channels(db)]
    )


@router.get("/{channel_id}/videos", response_model=ChannelVideoListResponse)
def get_channel_videos(
    channel_id: UUID, db: Session = Depends(get_db)
) -> ChannelVideoListResponse:
    channel = db.get(Channel, channel_id)
    if channel is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found"
        )

    return ChannelVideoListResponse(
        items=[
            ChannelVideoRead.model_validate(video)
            for video in list_channel_videos(db, channel_id)
        ]
    )
