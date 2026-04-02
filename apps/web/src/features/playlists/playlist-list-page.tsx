import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, FolderOpen, RefreshCw, Plus, ListMusic } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../utils/ui";
import { useAllPlaylistVideos, useOpenPlaylistFolder, usePlaylists, useRescanLibrary } from "./use-playlists";
import { FormState, initialFormState, PlaylistFilter } from "./types";
import { CreatePlaylistModal } from "./components/create-playlist-modal";

export function PlaylistListPage() {
  const navigate = useNavigate();
  const { data, isLoading } = usePlaylists();
  const videos = useAllPlaylistVideos();
  const openPlaylistFolder = useOpenPlaylistFolder();
  const rescanLibrary = useRescanLibrary();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [playlistFilter, setPlaylistFilter] = useState<PlaylistFilter>("active");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const playlistCount = data?.items.length ?? 0;
  const activePlaylistCount = data?.items.filter((playlist) => playlist.active).length ?? 0;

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
      const leftStats = videoStatsByPlaylist.get(left.id) ?? { total: 0, downloaded: 0, failed: 0 };
      const rightStats = videoStatsByPlaylist.get(right.id) ?? { total: 0, downloaded: 0, failed: 0 };
      const leftPercentage = leftStats.total > 0 ? leftStats.downloaded / leftStats.total : 0;
      const rightPercentage = rightStats.total > 0 ? rightStats.downloaded / rightStats.total : 0;

      if (rightPercentage !== leftPercentage) {
        return rightPercentage - leftPercentage;
      }

      return left.title.localeCompare(right.title);
    });

  function handleCreateSuccess(playlistId: string) {
    navigate(`/playlists/${playlistId}`);
  }

  function handleOpenYoutubePlaylist(sourceUrl: string) {
    window.open(sourceUrl, "_blank", "noopener,noreferrer");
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
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{playlistCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Tracked Playlists</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">{activePlaylistCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Active Sync</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{isLoading ? "..." : "Online"}</div>
            <p className="text-sm text-muted-foreground mt-1">System Status</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-destructive">0</div>
            <p className="text-sm text-muted-foreground mt-1">Errors Found</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Collections</CardTitle>
          <CardDescription>View and manage your synced playlists.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            {sortedVisiblePlaylists.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No playlists found. Add one to get started.
              </div>
            ) : (
              sortedVisiblePlaylists.map((playlist) => {
                const stats = videoStatsByPlaylist.get(playlist.id) ?? {
                  total: 0,
                  downloaded: 0,
                  failed: 0,
                };
                const downloadPercentage =
                  stats.total > 0 ? Math.round((stats.downloaded / stats.total) * 100) : 0;

                return (
                  <div
                    key={playlist.id}
                    className="flex flex-col gap-4 p-4 border-b last:border-0 hover:bg-muted/50 transition-colors lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          playlist.active
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        <ListMusic size={20} />
                      </div>
                      <div>
                        <div className="font-semibold flex items-center gap-2">
                          {playlist.title}
                          {playlist.active && (
                            <Badge variant="success" className="h-4 px-1 text-[10px]">
                              Active
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center gap-2">
                          <span>{stats.total} videos</span>
                          <span>•</span>
                          <span>{downloadPercentage}% Downloaded</span>
                          <span>•</span>
                          <span>
                            {playlist.resolution_limit ? `${playlist.resolution_limit}p` : "Best Quality"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenYoutubePlaylist(playlist.source_url)}
                      >
                        <ExternalLink size={16} className="mr-2" />
                        YouTube
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openPlaylistFolder.mutate(playlist.id)}
                        disabled={openPlaylistFolder.isPending}
                      >
                        <FolderOpen size={16} className="mr-2" />
                        Folder
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/playlists/${playlist.id}`)}>
                        Details
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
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
