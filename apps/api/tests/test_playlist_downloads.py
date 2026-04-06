from dataclasses import dataclass
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest

from app.api.routes.playlists import DownloadNewRequest, download_single_video_route
from app.services import downloads


@dataclass
class FakeScalarResult:
    items: list[object]

    def all(self) -> list[object]:
        return list(self.items)

    def first(self) -> object | None:
        return self.items[0] if self.items else None


class FakeSession:
    def __init__(self, playlist: object, videos: list[object]) -> None:
        self.playlist = playlist
        self.videos = videos
        self.get_calls: list[tuple[object, UUID]] = []
        self.scalars_calls: list[object] = []

    def get(self, model: object, object_id: UUID) -> object:
        self.get_calls.append((model, object_id))
        return self.playlist

    def scalars(self, statement: object) -> FakeScalarResult:
        self.scalars_calls.append(statement)
        return FakeScalarResult(self.videos)


def make_playlist(*, active: bool = True) -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid4(),
        active=active,
        folder_path="/tmp/playlist",
        title="Playlist",
        resolution_limit=720,
        last_downloaded_at=None,
    )


def make_playlist_video(playlist_id: UUID) -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid4(),
        playlist_id=playlist_id,
        playlist_index=0,
        video_id="video-1",
        title="Video 1",
        upload_date=None,
        duration_seconds=None,
        webpage_url="https://example.com/watch?v=video-1",
        thumbnail_url=None,
        local_path=None,
        downloaded=False,
        download_error=None,
        downloaded_at=None,
        last_seen_at=None,
        metadata_json={},
        created_at=None,
        updated_at=None,
    )


@pytest.mark.parametrize("download_result", [(1, 0, 1)])
def test_download_single_video_uses_playlist_video_lookup(
    monkeypatch: pytest.MonkeyPatch, download_result: tuple[int, int, int]
) -> None:
    playlist = make_playlist()
    video = make_playlist_video(playlist.id)
    db = FakeSession(playlist=playlist, videos=[video])

    monkeypatch.setattr(
        downloads, "_download_videos", lambda *args, **kwargs: download_result
    )

    result = downloads.download_single_video(db, playlist.id, video.id)

    assert result == (playlist, video, *download_result)
    assert db.get_calls == [(downloads.Playlist, playlist.id)]
    assert len(db.scalars_calls) == 1
    assert "playlist_videos" in str(db.scalars_calls[0])


@pytest.mark.parametrize("download_result", [(2, 0, 2)])
def test_download_missing_videos_uses_playlist_video_lookup(
    monkeypatch: pytest.MonkeyPatch, download_result: tuple[int, int, int]
) -> None:
    playlist = make_playlist()
    videos = [make_playlist_video(playlist.id), make_playlist_video(playlist.id)]
    db = FakeSession(playlist=playlist, videos=videos)

    monkeypatch.setattr(
        downloads, "_download_videos", lambda *args, **kwargs: download_result
    )

    result = downloads.download_missing_videos(db, playlist.id, batch_size=10)

    assert result == (playlist, *download_result)
    assert db.get_calls == [(downloads.Playlist, playlist.id)]
    assert len(db.scalars_calls) == 1
    assert "playlist_videos" in str(db.scalars_calls[0])


def test_download_single_video_route_forwards_to_service(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    playlist_id = uuid4()
    video_id = uuid4()
    fake_db = object()
    captured: dict[str, object] = {}

    def fake_download_single_video(
        db: object,
        *,
        playlist_id: UUID,
        video_id: UUID,
        cookies_browser: str | None = None,
    ) -> tuple[object, object, int, int, int]:
        captured["args"] = (db, playlist_id, video_id, cookies_browser)
        playlist = SimpleNamespace(id=playlist_id, title="Playlist")
        video = SimpleNamespace(id=video_id)
        return playlist, video, 1, 0, 1

    monkeypatch.setattr(
        "app.api.routes.playlists.download_single_video",
        fake_download_single_video,
    )

    response = download_single_video_route(
        playlist_id=playlist_id,
        video_id=video_id,
        payload=DownloadNewRequest(),
        db=fake_db,
    )

    assert captured["args"] == (fake_db, playlist_id, video_id, None)
    assert response == {
        "playlist_id": str(playlist_id),
        "title": "Playlist",
        "attempted_videos": 1,
        "downloaded_videos": 1,
        "failed_videos": 0,
    }
