from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Author
from app.schemas.author import AuthorListResponse, AuthorRead, AuthorVideoListResponse, AuthorVideoRead
from app.services.authors import list_author_videos, list_authors

router = APIRouter()


@router.get("", response_model=AuthorListResponse)
def get_authors(db: Session = Depends(get_db)) -> AuthorListResponse:
    return AuthorListResponse(
        items=[AuthorRead.model_validate(author) for author in list_authors(db)]
    )


@router.get("/{author_id}/videos", response_model=AuthorVideoListResponse)
def get_author_videos(
    author_id: UUID, db: Session = Depends(get_db)
) -> AuthorVideoListResponse:
    author = db.get(Author, author_id)
    if author is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Author not found"
        )

    return AuthorVideoListResponse(
        items=[AuthorVideoRead.model_validate(video) for video in list_author_videos(db, author_id)]
    )
