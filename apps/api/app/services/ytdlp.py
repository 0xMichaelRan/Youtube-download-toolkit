import json
import re
import subprocess
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Callable


PROGRESS_LINE_RE = re.compile(r"^\[download\]\s+(?P<progress>.+)$")
ROUND_ROBIN_COOKIES_BROWSER = "round-robin"


class YtDlpError(RuntimeError):
    pass


@dataclass
class PlaylistEntry:
    video_id: str
    title: str
    webpage_url: str
    thumbnail_url: str | None
    duration_seconds: int | None
    upload_date: datetime | None
    metadata_json: dict


@dataclass
class PlaylistSnapshot:
    playlist_id: str | None
    title: str
    entries: list[PlaylistEntry]


@dataclass
class VideoSnapshot:
    video_id: str
    title: str
    webpage_url: str
    channel_id: str | None
    channel: str | None
    channel_url: str | None
    playlist_id: str | None
    playlist_title: str | None
    thumbnail_url: str | None
    duration_seconds: int | None
    upload_date: datetime | None
    metadata_json: dict


@dataclass
class DownloadResult:
    local_path: str
    upload_date: datetime | None


def normalize_cookies_browser(browser: str | None) -> str | None:
    if not browser:
        return None

    return browser.strip().lower()


@dataclass(frozen=True)
class BrowserOption:
    value: str
    label: str


@dataclass(frozen=True)
class BrowserAvailability:
    options: list[BrowserOption]


def _build_format_selector(resolution_limit: int | None) -> str:
    if resolution_limit:
        return (
            f"bestvideo*[ext=mp4][vcodec^=avc1][height<={resolution_limit}]+bestaudio[ext=m4a]"
            f"/best[ext=mp4][vcodec^=avc1][height<={resolution_limit}]"
            f"/bestvideo*[ext=mp4][height<={resolution_limit}]+bestaudio[ext=m4a]"
            f"/bestvideo*[height<={resolution_limit}]+bestaudio"
            f"/best[ext=mp4][height<={resolution_limit}]"
            f"/best[height<={resolution_limit}]"
        )

    return (
        "bestvideo*[ext=mp4][vcodec^=avc1]+bestaudio[ext=m4a]"
        "/best[ext=mp4][vcodec^=avc1]"
        "/bestvideo*[ext=mp4]+bestaudio[ext=m4a]"
        "/bestvideo*+bestaudio"
        "/best[ext=mp4]"
        "/best"
    )


def _supported_browser_labels() -> dict[str, str]:
    return {
        "brave": "Brave",
        "chrome": "Chrome",
        "chromium": "Chromium",
        "edge": "Microsoft Edge",
        "firefox": "Firefox",
        "opera": "Opera",
        "safari": "Safari",
        "vivaldi": "Vivaldi",
        "whale": "Whale",
    }


def list_available_cookie_browsers() -> BrowserAvailability:
    labels = _supported_browser_labels()
    options = [BrowserOption(value=value, label=label) for value, label in labels.items()]

    options.sort(key=lambda option: option.label.lower())
    return BrowserAvailability(
        options=[BrowserOption(value=ROUND_ROBIN_COOKIES_BROWSER, label="Round-Robin"), *options]
    )


def _round_robin_cookie_browsers() -> list[str]:
    return [
        option.value
        for option in list_available_cookie_browsers().options
        if option.value != ROUND_ROBIN_COOKIES_BROWSER
    ]


def _metadata_cookie_browsers(cookies_browser: str | None) -> list[str | None]:
    normalized = normalize_cookies_browser(cookies_browser)
    if normalized == ROUND_ROBIN_COOKIES_BROWSER:
        return [*_round_robin_cookie_browsers(), None]
    if normalized:
        return [normalized, None]
    return [None]


def _run_json_metadata_command(
    base_cmd: list[str], cookies_browser: str | None, error_message: str
) -> tuple[dict | None, subprocess.CompletedProcess[str]]:
    last_result: subprocess.CompletedProcess[str] | None = None
    last_error: YtDlpError | None = None
    for browser in _metadata_cookie_browsers(cookies_browser):
        cmd = base_cmd
        if browser:
            cmd = base_cmd[:1] + ["--cookies-from-browser", browser] + base_cmd[1:]
        result = subprocess.run(cmd, capture_output=True, text=True, check=False)
        last_result = result
        try:
            return _load_json_payload(result, error_message), result
        except YtDlpError as exc:
            last_error = exc
            continue

    if last_error is not None:
        raise last_error
    raise YtDlpError(error_message)


def _run_yt_dlp_command(
    cmd: list[str],
    progress_callback: Callable[[str], None] | None = None,
) -> DownloadResult:
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )

    stdout_lines: list[str] = []
    stderr_lines: list[str] = []

    if process.stderr is not None:
        for raw_line in process.stderr:
            line = raw_line.strip()
            if not line:
                continue
            stderr_lines.append(line)
            match = PROGRESS_LINE_RE.match(line)
            if match and progress_callback is not None:
                progress_callback(match.group("progress"))

    if process.stdout is not None:
        stdout_lines = [line.strip() for line in process.stdout if line.strip()]

    return_code = process.wait()
    if return_code != 0:
        raise YtDlpError(
            "\n".join(stderr_lines).strip() or "yt-dlp failed to download video"
        )

    local_path = ""
    upload_date: datetime | None = None
    for line in stdout_lines:
        if line.startswith("YT_DOWN_UPLOAD_DATE:"):
            upload_date = _parse_upload_date(
                line.removeprefix("YT_DOWN_UPLOAD_DATE:").strip() or None
            )
        elif line.startswith("YT_DOWN_FILEPATH:"):
            local_path = line.removeprefix("YT_DOWN_FILEPATH:").strip()

    if not local_path:
        raise YtDlpError("yt-dlp did not report a downloaded file path")

    return DownloadResult(local_path=str(Path(local_path)), upload_date=upload_date)


def _parse_upload_date(value: str | None) -> datetime | None:
    if not value:
        return None

    try:
        parsed = datetime.strptime(value, "%Y%m%d")
    except ValueError:
        return None

    return parsed.replace(tzinfo=UTC)


def _load_json_payload(
    result: subprocess.CompletedProcess[str], error_message: str
) -> dict | None:
    if result.returncode != 0 and not result.stdout.strip():
        raise YtDlpError(result.stderr.strip() or error_message)

    try:
        payload = json.loads(result.stdout)
    except json.JSONDecodeError as exc:
        raise YtDlpError(result.stderr.strip() or error_message) from exc

    if payload is None:
        return None
    if not isinstance(payload, dict):
        raise YtDlpError(result.stderr.strip() or error_message)
    return payload


def _first_text_value(payload: dict, keys: tuple[str, ...]) -> str | None:
    for key in keys:
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def _normalize_youtube_language(language: str | None) -> str | None:
    if not language:
        return None

    normalized = language.strip()
    if not normalized:
        return None

    if normalized.lower() == "zh-hans":
        return "zh-CN"

    return normalized


def fetch_flat_playlist(
    url: str, cookies_browser: str | None = None, language: str | None = None
) -> PlaylistSnapshot:
    normalized_language = _normalize_youtube_language(language)
    cmd = [
        "yt-dlp",
        "--flat-playlist",
        "--ignore-errors",
        "--no-abort-on-error",
        "--compat-options",
        "no-youtube-unavailable-videos",
        "-J",
    ]
    if normalized_language:
        cmd.extend(
            ["--extractor-args", f"youtube:lang={normalized_language},{normalized_language}"]
        )
    cmd.append(url)
    payload, result = _run_json_metadata_command(
        cmd, cookies_browser, "yt-dlp failed to fetch playlist metadata"
    )
    if payload is None:
        raise YtDlpError(
            result.stderr.strip() or "yt-dlp did not return playlist metadata"
        )

    entries: list[PlaylistEntry] = []
    for raw_entry in payload.get("entries", []):
        video_id = raw_entry.get("id")
        title = raw_entry.get("title")
        if not video_id or not title:
            continue

        webpage_url = raw_entry.get("url")
        if not webpage_url or not webpage_url.startswith("http"):
            webpage_url = f"https://www.youtube.com/watch?v={video_id}"

        entries.append(
            PlaylistEntry(
                video_id=video_id,
                title=title,
                webpage_url=webpage_url,
                thumbnail_url=raw_entry.get("thumbnail"),
                duration_seconds=raw_entry.get("duration"),
                upload_date=_parse_upload_date(raw_entry.get("upload_date")),
                metadata_json=raw_entry,
            )
        )

    return PlaylistSnapshot(
        playlist_id=payload.get("id"),
        title=payload.get("title") or "Untitled playlist",
        entries=entries,
    )


def fetch_video_metadata(url: str, cookies_browser: str | None = None) -> VideoSnapshot:
    cmd = [
        "yt-dlp",
        "--no-playlist",
        "--skip-download",
        "-J",
        url,
    ]
    payload, result = _run_json_metadata_command(
        cmd, cookies_browser, "yt-dlp failed to fetch video metadata"
    )
    if payload is None:
        raise YtDlpError(result.stderr.strip() or "yt-dlp did not return video metadata")

    video_id = payload.get("id")
    title = payload.get("title")
    if not video_id or not title:
        raise YtDlpError("yt-dlp did not return a video id and title")

    webpage_url = payload.get("webpage_url") or payload.get("original_url") or url
    thumbnails = payload.get("thumbnails") or []
    thumbnail_url = payload.get("thumbnail")
    if not thumbnail_url and thumbnails:
        thumbnail_url = thumbnails[-1].get("url")

    channel = _first_text_value(
        payload,
        (
            "channel",
            "uploader",
            "creator",
            "artist",
            "uploader_id",
            "channel_id",
        ),
    )
    playlist_title = _first_text_value(payload, ("playlist", "playlist_title"))
    return VideoSnapshot(
        video_id=video_id,
        title=title,
        webpage_url=webpage_url,
        channel_id=payload.get("channel_id") or payload.get("uploader_id"),
        channel=channel,
        channel_url=payload.get("channel_url") or payload.get("uploader_url"),
        playlist_id=payload.get("playlist_id"),
        playlist_title=playlist_title,
        thumbnail_url=thumbnail_url,
        duration_seconds=payload.get("duration"),
        upload_date=_parse_upload_date(payload.get("upload_date")),
        metadata_json=payload,
    )


def download_video(
    url: str,
    output_template: str,
    cookies_browser: str | None = None,
    resolution_limit: int | None = None,
    output_format: str = "mp4",
    progress_callback: Callable[[str], None] | None = None,
    retry_without_cookies: bool = True,
) -> DownloadResult:
    cookies_browser = normalize_cookies_browser(cookies_browser)
    if cookies_browser == ROUND_ROBIN_COOKIES_BROWSER:
        last_error: YtDlpError | None = None
        for browser in _round_robin_cookie_browsers():
            try:
                return download_video(
                    url=url,
                    output_template=output_template,
                    cookies_browser=browser,
                    resolution_limit=resolution_limit,
                    output_format=output_format,
                    progress_callback=progress_callback,
                    retry_without_cookies=False,
                )
            except YtDlpError as exc:
                last_error = exc
                continue

        try:
            return download_video(
                url=url,
                output_template=output_template,
                cookies_browser=None,
                resolution_limit=resolution_limit,
                output_format=output_format,
                progress_callback=progress_callback,
            )
        except YtDlpError as exc:
            if last_error is not None:
                raise YtDlpError(
                    f"{last_error} | no-cookies fallback failed: {exc}"
                ) from exc
            raise

    base_cmd = [
        "yt-dlp",
        "--print",
        "before_dl:YT_DOWN_UPLOAD_DATE:%(upload_date)s",
        "--print",
        "after_move:YT_DOWN_FILEPATH:%(filepath)s",
        "--newline",
        "--merge-output-format",
        output_format,
        "-f",
        _build_format_selector(resolution_limit),
        "-o",
        output_template,
        url,
    ]
    if cookies_browser:
        try:
            return _run_yt_dlp_command(
                [
                    "yt-dlp",
                    "--print",
                    "before_dl:YT_DOWN_UPLOAD_DATE:%(upload_date)s",
                    "--print",
                    "after_move:YT_DOWN_FILEPATH:%(filepath)s",
                    "--newline",
                    "--cookies-from-browser",
                    cookies_browser,
                    "--merge-output-format",
                    output_format,
                ]
                + [
                    "-f",
                    _build_format_selector(resolution_limit),
                    "-o",
                    output_template,
                    url,
                ],
                progress_callback=progress_callback,
            )
        except YtDlpError as exc:
            if not retry_without_cookies:
                raise

            try:
                return _run_yt_dlp_command(base_cmd, progress_callback=progress_callback)
            except YtDlpError:
                raise YtDlpError(f"{exc} | retry without cookies also failed") from exc

    return _run_yt_dlp_command(base_cmd, progress_callback=progress_callback)
