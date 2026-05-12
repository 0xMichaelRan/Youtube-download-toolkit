# YouTube Download Toolkit

A self-hosted web application for tracking and downloading YouTube playlists using `yt-dlp`.

## Features

- Track YouTube playlists and automatically discover new videos.
- Download videos sequentially with configurable resolution limits.
- Rescan local folders to reconcile database state with physical files.
- Manage multiple playlists with active/inactive toggles.
- View download activity logs in real-time.

## Quick Start (Docker)

The easiest way to run the toolkit is using Docker.

1.  **Start the containers**:
    ```bash
    docker-compose up --build
    ```

2.  **Access the app**:
    - Web UI: [http://localhost:3017](http://localhost:3017)
    - API: [http://localhost:8017/api/health](http://localhost:8017/api/health)

3.  **Media Storage**:
    Videos are stored in the `./media` directory on your host, which is mapped to `/app/media` inside the container.

> **Note on Folder Picker**: The native folder picker (pop-up window) is **not available** when running inside Docker. Please enter folder paths manually in the playlist settings. Use paths relative to `/app/media` or absolute paths within the container.

## Local Development (Native)

If you are on macOS or Windows and want to use the native folder picker, you should run the project natively.

### Prerequisites

- Python 3.12+
- Node.js 22+
- PostgreSQL (running locally or via Docker)
- FFmpeg installed on your system

### Backend (API)

1.  **Install dependencies**:
    ```bash
    cd apps/api
    uv sync
    ```

2.  **Run migrations**:
    ```bash
    uv run alembic upgrade head
    ```

3.  **Start the server**:
    ```bash
    uv run main.py
    ```

### Frontend (Web)

1.  **Install dependencies**:
    ```bash
    cd apps/web
    pnpm install
    ```

2.  **Start the dev server**:
    ```bash
    pnpm dev
    ```

3.  **Access the app**: [http://localhost:3017](http://localhost:3017)

## Configuration

Environment variables can be set in `apps/api/.env` (backend) and `apps/web/.env` (frontend, prefixed with `VITE_`).

The default local ports are `3017` for the frontend and `8017` for the backend.

Key Backend Variables:
- `DATABASE_URL`: Connection string for PostgreSQL.
- `MEDIA_ROOT`: Root directory for downloads (default: `./assets`).
- `LOG_LEVEL`: `DEBUG`, `INFO`, `WARN`, `ERROR`.
- `DEFAULT_COOKIES_BROWSER`: Browser to use for yt-dlp cookies (e.g., `chrome`, `firefox`).
