import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, FolderOpen, RefreshCw, Plus, ListMusic } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../utils/ui";
import { formatRelativeTime } from "../../utils";
import {
  useAllPlaylistVideos,
  useOpenPlaylistFolder,
  usePlaylists,
  useRescanLibrary,
  useSyncPlaylist,
} from "./use-playlists";
import { FormState, initialFormState, PlaylistFilter } from "./types";
import { CreatePlaylistModal } from "./components/create-playlist-modal";

export function PlaylistListPage() {
  const navigate = useNavigate();
  const { data } = usePlaylists();
  const videos = useAllPlaylistVideos();
  const openPlaylistFolder = useOpenPlaylistFolder();
  const syncPlaylist = useSyncPlaylist();
  const rescanLibrary = useRescanLibrary();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [playlistFilter, setPlaylistFilter] = useState<PlaylistFilter>("active");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const playlistCount = data?.items.length ?? 0;
  const activePlaylistCount = data?.items.filter((playlist) => playlist.active).length ?? 0;
  const inactivePlaylistCount = Math.max(playlistCount - activePlaylistCount, 0);
  const totalVideosCount = videos.data?.items.length ?? 0;
  const mostRecentSyncAt = data?.items
    .map((playlist) => playlist.last_synced_at ?? playlist.last_checked_at)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ?? null;

  function getPlaylistSyncTime(playlist: {
    last_synced_at: string | null;
    last_checked_at: string | null;
    created_at: string;
  }) {
    return new Date(playlist.last_synced_at ?? playlist.last_checked_at ?? playlist.created_at).getTime();
  }

  const videoStatsByPlaylist = new Map<string, { total: number; downloaded: number; failed: number }>();
  const visiblePlaylists =
    data?.items.filter((playlist) => (playlistFilter === "active" ? playlist.active : !playlist.active)) ?? [];

  videos.data?.items.forEach((video) => {
    const current = videoStatsByPlaylist.get(video.playlist_id) ?? { total: 0, downloaded: 0, failed: 0 };
    current.total += 1;
    if (video.downloaded) current.downloaded += 1;
    if (!video.downloaded && video.download_error) current.failed += 1;
    videoStatsByPlaylist.set(video.playlist_id, current);
  });

  const sortedVisiblePlaylists = visiblePlaylists
    .slice()
    .sort((left, right) => {
      const leftTimestamp = getPlaylistSyncTime(left);
      const rightTimestamp = getPlaylistSyncTime(right);

      if (rightTimestamp !== leftTimestamp) {
        return rightTimestamp - leftTimestamp;
      }

      return left.title.localeCompare(right.title);
    });

  function handleCreateSuccess(playlistId: string) {
    navigate(`/playlists/${playlistId}`);
  }

  function handleOpenYoutubePlaylist(sourceUrl: string) {
    window.open(sourceUrl, "_blank", "noopener,noreferrer");
  }

  function handleOpenPlaylistDetails(playlistId: string) {
    navigate(`/playlists/${playlistId}`);
  }

  function handleSyncPlaylist(playlistId: string) {
    syncPlaylist.mutate({ playlistId });
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Playlists</h1>
          <p className="text-muted-foreground mt-2">Manage and track your YouTube collections.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => rescanLibrary.mutate()}
            disabled={rescanLibrary.isPending}
          >
            <RefreshCw size={16} className={cn("mr-2", rescanLibrary.isPending && "animate-spin")} />
            Rescan
          </Button>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={16} className="mr-2" />
            Add
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              <span className="text-primary">{activePlaylistCount}/</span>{playlistCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Active</p>
          </CardContent>
        </Card>
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              <span className="text-amber-500">{inactivePlaylistCount}/</span>{playlistCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Inactive</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalVideosCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Videos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{mostRecentSyncAt ? formatRelativeTime(mostRecentSyncAt) : "Never"}</div>
            <p className="text-sm text-muted-foreground mt-1">Last Sync</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>All Collections</CardTitle>
              <CardDescription>View and manage your synced playlists.</CardDescription>
            </div>
            <div className="flex items-center rounded-lg bg-muted p-1 gap-0.5 self-start sm:self-auto">
              <button
                onClick={() => setPlaylistFilter("active")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                  playlistFilter === "active"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Active
              </button>
              <button
                onClick={() => setPlaylistFilter("inactive")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                  playlistFilter === "inactive"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Inactive
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {sortedVisiblePlaylists.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <ListMusic size={32} className="mx-auto mb-3 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No playlists found. Add one to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sortedVisiblePlaylists.map((playlist) => {
                const stats = videoStatsByPlaylist.get(playlist.id) ?? {
                  total: 0,
                  downloaded: 0,
                  failed: 0,
                };
                const downloadPercentage =
                  stats.total > 0 ? Math.round((stats.downloaded / stats.total) * 100) : 0;
                const isComplete = downloadPercentage === 100 && stats.total > 0;
                const lastSyncedAt = playlist.last_synced_at ?? playlist.last_checked_at;

                return (
                  <div
                    key={playlist.id}
                    className="group flex flex-col rounded-xl border border-border bg-secondary/30 hover:bg-secondary/50 hover:border-primary/20 transition-all duration-200"
                  >
                    <div
                      role="link"
                      tabIndex={0}
                      aria-label={`Open ${playlist.title}`}
                      onClick={() => handleOpenPlaylistDetails(playlist.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          handleOpenPlaylistDetails(playlist.id);
                        }
                      }}
                      className="cursor-pointer flex flex-col flex-1 transition-colors hover:bg-background/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <div className="flex items-start gap-3 p-4 pb-3">
                        <div
                          className={cn(
                            "mt-0.5 w-9 h-9 shrink-0 rounded-lg flex items-center justify-center",
                            playlist.active
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <ListMusic size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm leading-snug line-clamp-1">
                              {playlist.title}
                            </span>
                            {playlist.active ? (
                              <Badge variant="success" className="h-4 px-1.5 text-[10px] shrink-0">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="h-4 px-1.5 text-[10px] shrink-0">
                                Paused
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                            <span>{stats.total} videos</span>
                            <span className="opacity-40">·</span>
                            <span>
                              {playlist.resolution_limit ? `${playlist.resolution_limit}p` : "Best"}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Last synced {lastSyncedAt ? formatRelativeTime(lastSyncedAt) : "never"}
                          </div>
                        </div>
                      </div>

                      <div className="px-4 pb-4 mt-auto">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-muted-foreground">Downloaded</span>
                          <span
                            className={cn(
                              "text-xs font-semibold tabular-nums",
                              isComplete ? "text-emerald-500" : "text-primary"
                            )}
                          >
                            {downloadPercentage}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              isComplete ? "bg-emerald-500" : "bg-primary"
                            )}
                            style={{ width: `${downloadPercentage}%` }}
                          />
                        </div>
                        {stats.failed > 0 && (
                          <p className="mt-1.5 text-[11px] text-destructive/80">
                            {stats.failed} failed
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-auto grid grid-cols-3 border-t border-border/60 divide-x divide-border/60">
                      <button
                        onClick={() => handleOpenYoutubePlaylist(playlist.source_url)}
                        className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-500 hover:text-red-600 hover:bg-red-500/10 transition-colors rounded-bl-xl"
                      >
                        <ExternalLink size={13} />
                        YouTube
                      </button>
                      <button
                        onClick={() => openPlaylistFolder.mutate(playlist.id)}
                        disabled={openPlaylistFolder.isPending}
                        className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-sky-600 hover:text-sky-700 hover:bg-sky-500/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <FolderOpen size={13} />
                        Folder
                      </button>
                      <button
                        onClick={() => handleSyncPlaylist(playlist.id)}
                        disabled={syncPlaylist.isPending}
                        className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-primary hover:text-primary hover:bg-primary/10 transition-colors rounded-br-xl disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <RefreshCw size={13} className={cn(syncPlaylist.isPending && "animate-spin")} />
                        Sync
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <CreatePlaylistModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        form={form}
        setForm={setForm}
        onSuccess={handleCreateSuccess}
      />
    </div>
  );
}
