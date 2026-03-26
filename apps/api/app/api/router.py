from fastapi import APIRouter

from app.api.routes import activity, authors as channels, health, intake, library, playlists, settings, videos

api_router = APIRouter()
api_router.include_router(activity.router, prefix="/activity", tags=["activity"])
api_router.include_router(channels.router, prefix="/channels", tags=["channels"])
api_router.include_router(health.router, tags=["health"])
api_router.include_router(intake.router, prefix="/intake", tags=["intake"])
api_router.include_router(library.router, prefix="/library", tags=["library"])
api_router.include_router(playlists.router, prefix="/playlists", tags=["playlists"])
api_router.include_router(settings.router, prefix="/settings", tags=["settings"])
api_router.include_router(videos.router, prefix="/videos", tags=["videos"])
