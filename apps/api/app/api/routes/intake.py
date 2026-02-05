from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import SessionLocal, get_db
from app.models import Author, AuthorVideo, Playlist
from app.schemas.author import AuthorRead, AuthorVideoRead
from app.schemas.playlist import PlaylistRead
from app.services.authors import (
    download_author_video,
    upsert_author_for_video,
    upsert_author_video,
)
from app.services.playlists import prepare_new_playlist_folder, slugify_folder_name, sync_playlist
from app.services.ytdlp import YtDlpError, fetch_flat_playlist, fetch_video_metadata

router = APIRouter()


class YouTubeIntakeRequest(BaseModel):
    url: str = Field(min_length=1)
    resolution_limit: int | None = Field(default=720, ge=1)
    cookies_browser: str | None = None
    mode: str | None = None
    video_destination: str | None = None
    format: str = "mp4"


class YouTubeIntakeResponse(BaseModel):
    kind: str
    playlist: PlaylistRead | None = None
    author: AuthorRead | None = None
    video: AuthorVideoRead | None = None
    downloaded_videos: int = 0
    failed_videos: int = 0


class YouTubeStageResponse(BaseModel):
    kind: str
    url: str
    video_title: str | None = None
    video_id: str | None = None
    playlist_title: str | None = None
    playlist_id: str | None = None
    author_name: str | None = None
    author_id: str | None = None
    thumbnail_url: str | None = None
    duration_seconds: int | None = None
    can_track_playlist: bool = False


def _is_playlist_url(url: str) -> bool:
    return "list=" in url or "/playlist" in url


def _is_playlist_mode(payload: YouTubeIntakeRequest) -> bool:
    return payload.mode == "playlist" or (
        payload.mode is None and _is_playlist_url(payload.url.strip())
    )


def _download_author_video_job(
    author_id: UUID,
    video_id: UUID,
    resolution_limit: int | None,
    cookies_browser: str | None,
    playlist_folder_name: str | None,
    output_format: str,
) -> None:
    db = SessionLocal()
    try:
        author = db.get(Author, author_id)
        video = db.get(AuthorVideo, video_id)
        if author is None or video is None:
            return
        download_author_video(
            db,
            author,
            video,
            resolution_limit=resolution_limit,
            cookies_browser=cookies_browser,
            playlist_folder_name=playlist_folder_name,
            output_format=output_format,
        )
    finally:
        db.close()


@router.post("/youtube-url/stage", response_model=YouTubeStageResponse)
def stage_youtube_url(payload: YouTubeIntakeRequest) -> YouTubeStageResponse:
    url = payload.url.strip()
    if not url:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="YouTube URL is required",
        )

    try:
        snapshot = fetch_video_metadata(url, cookies_browser=payload.cookies_browser)
        playlist_title = snapshot.playlist_title
        playlist_id = snapshot.playlist_id
        if _is_playlist_url(url) and not playlist_title:
            try:
                playlist_snapshot = fetch_flat_playlist(
                    url, cookies_browser=payload.cookies_browser
                )
                playlist_title = playlist_snapshot.title
                playlist_id = playlist_id or playlist_snapshot.playlist_id
            except YtDlpError:
                pass
        return YouTubeStageResponse(
            kind="video",
            url=url,
            video_title=snapshot.title,
            video_id=snapshot.video_id,
            playlist_title=playlist_title,
            playlist_id=playlist_id,
            author_name=snapshot.channel,
            author_id=snapshot.channel_id,
            thumbnail_url=snapshot.thumbnail_url,
            duration_seconds=snapshot.duration_seconds,
            can_track_playlist=bool(playlist_id or _is_playlist_url(url)),
        )
    except YtDlpError as exc:
        if not _is_playlist_url(url):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)
            ) from exc

    try:
        playlist_snapshot = fetch_flat_playlist(url, cookies_browser=payload.cookies_browser)
        return YouTubeStageResponse(
            kind="playlist",
            url=url,
            playlist_title=playlist_snapshot.title,
            playlist_id=playlist_snapshot.playlist_id,
            can_track_playlist=True,
        )
    except YtDlpError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)
        ) from exc


@router.post("/youtube-url", response_model=YouTubeIntakeResponse)
def intake_youtube_url(
    payload: YouTubeIntakeRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> YouTubeIntakeResponse:
    url = payload.url.strip()
    if not url:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="YouTube URL is required",
        )

    try:
        if _is_playlist_mode(payload):
            playlist = db.scalar(select(Playlist).where(Playlist.source_url == url))
            if playlist is None:
                snapshot = fetch_flat_playlist(url, cookies_browser=payload.cookies_browser)
                folder_name, folder_path, use_title_as_folder = prepare_new_playlist_folder(
                    db,
                    title=snapshot.title,
                    folder_name=None,
                    folder_path=None,
                )
                playlist = Playlist(
                    source_url=url,
                    playlist_id=snapshot.playlist_id,
                    title=snapshot.title,
                    folder_name=folder_name,
                    folder_path=folder_path,
                    use_title_as_folder=use_title_as_folder,
                    resolution_limit=payload.resolution_limit,
                    active=True,
                )
                db.add(playlist)
                db.commit()
                db.refresh(playlist)
            result = sync_playlist(db, playlist.id, cookies_browser=payload.cookies_browser)
            return YouTubeIntakeResponse(
                kind="playlist",
                playlist=PlaylistRead.model_validate(result.playlist),
            )

        snapshot = fetch_video_metadata(url, cookies_browser=payload.cookies_browser)
        author = upsert_author_for_video(db, snapshot)
        video = upsert_author_video(db, author, snapshot)
        db.commit()
        db.refresh(author)
        db.refresh(video)
        playlist_folder_name = None
        if payload.video_destination == "playlist" and snapshot.playlist_title:
            playlist_folder_name = slugify_folder_name(snapshot.playlist_title)
        background_tasks.add_task(
            _download_author_video_job,
            author.id,
            video.id,
            resolution_limit=payload.resolution_limit,
            cookies_browser=payload.cookies_browser,
            playlist_folder_name=playlist_folder_name,
            output_format=payload.format,
        )
        db.refresh(author)
        db.refresh(video)
        return YouTubeIntakeResponse(
            kind="author",
            author=AuthorRead.model_validate(author),
            video=AuthorVideoRead.model_validate(video),
            downloaded_videos=0,
            failed_videos=0,
        )
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="YouTube URL already exists"
        ) from exc
    except YtDlpError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)
        ) from exc
    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc
