import { Dispatch, FormEvent, SetStateAction, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  RefreshCw,
  ArrowLeft,
  Play,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Settings as SettingsIcon,
  Video as VideoIcon,
} from "lucide-react";
import { formatRelativeTime, isUndownloadableError } from "../../utils";
import {
  useCookieBrowsers,
  useDeletePlaylist,
  useDownloadVideo,
  useDownloadNewVideos,
  usePlaylistVideos,
  usePlaylists,
  useSyncPlaylist,
  useUpdatePlaylist,
} from "./use-playlists";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../utils/ui";
import {
  DetailContentTab,
  FormState,
  initialFormState,
  SyncLanguage,
  VideoDownloadFilter,
} from "./types";
import { getVideoStatusLabel } from "./video-status-utils";
import { SyncPlaylistModal } from "./components/sync-playlist-modal";
import { DownloadModal } from "./components/download-modal";

export function PlaylistDetailPage() {
  const navigate = useNavigate();
  const { playlistId } = useParams<{ playlistId: string }>();
  const { data } = usePlaylists();
  const cookieBrowsers = useCookieBrowsers();
  const syncPlaylist = useSyncPlaylist();
  const downloadNewVideos = useDownloadNewVideos();
  const downloadVideo = useDownloadVideo();
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();

  const [editForm, setEditForm] = useState<FormState>(initialFormState);
  const [detailContentTab, setDetailContentTab] = useState<DetailContentTab>("videos");
  const [videoDownloadFilter, setVideoDownloadFilter] = useState<VideoDownloadFilter>("all");
  const [downloadBatchSize, setDownloadBatchSize] = useState("5");
  const [downloadBrowser, setDownloadBrowser] = useState("round-robin");
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [syncLanguage, setSyncLanguage] = useState<SyncLanguage>("en");
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

  const selectedPlaylistId = playlistId ?? null;
  const selectedVideos = usePlaylistVideos(selectedPlaylistId);
  const selectedPlaylist = data?.items.find((playlist) => playlist.id === selectedPlaylistId) ?? null;

  const totalVideosCount = selectedVideos.data?.items.length ?? 0;
  const downloadedCount = selectedVideos.data?.items.filter((video) => video.downloaded).length ?? 0;
  const undownloadableCount =
    selectedVideos.data?.items.filter(
      (video) => !video.downloaded && isUndownloadableError(video.download_error)
    ).length ?? 0;
  const pendingDownloadCount = Math.max(0, totalVideosCount - downloadedCount - undownloadableCount);
  const downloadedPercent = totalVideosCount > 0 ? Math.round((downloadedCount / totalVideosCount) * 100) : 0;
  const pendingDownloadPercent =
    totalVideosCount > 0 ? Math.round((pendingDownloadCount / totalVideosCount) * 100) : 0;
  const undownloadablePercent =
    totalVideosCount > 0 ? Math.round((undownloadableCount / totalVideosCount) * 100) : 0;

  const browserOptions = cookieBrowsers.data?.options ?? [];

  const sortedSelectedVideos =
    selectedVideos.data?.items
      .slice()
      .sort((left, right) => {
        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime();
      }) ?? [];

  const pendingDownloadVideos = sortedSelectedVideos.filter(
    (video) => !video.downloaded && !isUndownloadableError(video.download_error)
  );
  const undownloadableVideos = sortedSelectedVideos.filter(
    (video) => !video.downloaded && isUndownloadableError(video.download_error)
  );

  const filteredSelectedVideos = sortedSelectedVideos.filter((video) => {
    if (videoDownloadFilter === "downloaded") return video.downloaded;
    if (videoDownloadFilter === "pending-download")
      return !video.downloaded && !isUndownloadableError(video.download_error);
    if (videoDownloadFilter === "undownloadable")
      return !video.downloaded && isUndownloadableError(video.download_error);
    return true;
  });

  const nextBatchVideos = pendingDownloadVideos.slice(0, Number(downloadBatchSize));

  useEffect(() => {
    if (!selectedPlaylist) {
      setEditForm(initialFormState);
      return;
    }
    setEditForm({
      source_url: selectedPlaylist.source_url,
      title: selectedPlaylist.title,
      folder_name: selectedPlaylist.folder_name,
      folder_path: selectedPlaylist.folder_path,
      resolution_limit: selectedPlaylist.resolution_limit?.toString() ?? "",
    });
  }, [selectedPlaylist]);

  function updateEditField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setEditForm((current) => ({ ...current, [field]: value }));
  }

  function updateTitleAndFolder(updater: Dispatch<SetStateAction<FormState>>, title: string) {
    updater((current) => ({ ...current, title, folder_name: title }));
  }

  async function handleUpdateSelectedPlaylist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlaylistId) return;
    await updatePlaylist.mutateAsync({
      playlistId: selectedPlaylistId,
      input: {
        title: editForm.title.trim(),
        folder_name: editForm.title.trim(),
        folder_path: editForm.folder_path.trim() || undefined,
        resolution_limit: editForm.resolution_limit ? Number(editForm.resolution_limit) : null,
        active: selectedPlaylist?.active ?? true,
      },
    });
  }

  async function handleDeleteSelectedPlaylist() {
    if (!selectedPlaylistId) return;
    await deletePlaylist.mutateAsync(selectedPlaylistId);
    navigate("/playlists");
  }

  async function handleToggleSelectedPlaylistActive() {
    if (!selectedPlaylistId || !selectedPlaylist) return;
    await updatePlaylist.mutateAsync({
      playlistId: selectedPlaylistId,
      input: { active: !selectedPlaylist.active },
    });
  }

  function handleOpenDownloadModal() {
    setDownloadBatchSize("5");
    setIsDownloadModalOpen(true);
  }

  async function handleAdHocDownload(videoId: string) {
    if (!selectedPlaylist) return;
    await downloadVideo.mutateAsync({
      playlistId: selectedPlaylist.id,
      videoId,
      cookiesBrowser: "round-robin",
    });
  }

  if (!selectedPlaylist) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <Link
          to="/playlists"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft size={16} />
          Back to Playlists
        </Link>
        <div className="text-center text-muted-foreground py-12">Playlist not found.</div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-6">
        <Link
          to="/playlists"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft size={16} />
          Back to Playlists
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{selectedPlaylist.title}</h1>
            <p className="text-muted-foreground mt-2 flex items-center gap-2">
              {selectedPlaylist.source_url}
              <ExternalLink size={14} className="cursor-pointer hover:text-foreground" />
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => setIsSyncModalOpen(true)} disabled={syncPlaylist.isPending}>
              <RefreshCw size={16} className={cn("mr-2", syncPlaylist.isPending && "animate-spin")} />
              {syncPlaylist.isPending ? "Syncing..." : "Sync"}
            </Button>
            {selectedPlaylist.active && (
              <Button variant="outline" disabled={pendingDownloadCount === 0} onClick={handleOpenDownloadModal}>
                <Play size={16} className="mr-2 fill-current" />
                Download pending ({pendingDownloadCount})
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalVideosCount}</div>
            <p className="text-sm text-muted-foreground mt-1">Total Videos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">{downloadedPercent}%</div>
            <p className="text-sm text-muted-foreground mt-1">Downloaded</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-amber-500">
              {pendingDownloadCount}/{totalVideosCount}
            </div>
            <p className="text-sm text-muted-foreground mt-1">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-destructive">{undownloadablePercent}%</div>
            <p className="text-sm text-muted-foreground mt-1">Undownloadable</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-0">
          <div className="flex items-center gap-4 border-b border-border">
            <button
              className={cn(
                "px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-[2px]",
                detailContentTab === "videos"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setDetailContentTab("videos")}
            >
              <div className="flex items-center gap-2">
                <VideoIcon size={16} />
                Videos
              </div>
            </button>
            <button
              className={cn(
                "px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-[2px]",
                detailContentTab === "settings"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setDetailContentTab("settings")}
            >
              <div className="flex items-center gap-2">
                <SettingsIcon size={16} />
                Settings
              </div>
            </button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {detailContentTab === "videos" ? (
            <div className="space-y-6">
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Button
                  variant={videoDownloadFilter === "all" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setVideoDownloadFilter("all")}
                >
                  All ({totalVideosCount})
                </Button>
                <Button
                  variant={videoDownloadFilter === "downloaded" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setVideoDownloadFilter("downloaded")}
                >
                  Downloaded ({downloadedCount})
                </Button>
                <Button
                  variant={videoDownloadFilter === "pending-download" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setVideoDownloadFilter("pending-download")}
                >
                  Pending download ({pendingDownloadCount})
                </Button>
                <Button
                  variant={videoDownloadFilter === "undownloadable" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setVideoDownloadFilter("undownloadable")}
                >
                  Undownloadable ({undownloadableCount})
                </Button>
              </div>

              {videoDownloadFilter === "pending-download" && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-semibold">Ready to download</div>
                  </div>
                  <Button onClick={handleOpenDownloadModal} disabled={pendingDownloadVideos.length === 0}>
                    Download {pendingDownloadVideos.length} Videos Now
                  </Button>
                </div>
              )}

              {videoDownloadFilter === "undownloadable" && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
                  <div className="font-semibold text-destructive">Unavailable to download</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    These {undownloadableVideos.length} item(s) are blocked, private, members-only, or otherwise
                    unavailable right now.
                  </div>
                </div>
              )}

              {filteredSelectedVideos.length ? (
                <div className="rounded-md border divide-y">
                  {filteredSelectedVideos.map((video) => (
                    <div
                      key={video.id}
                      className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center",
                            video.downloaded
                              ? "bg-emerald-500/10 text-emerald-500"
                              : isUndownloadableError(video.download_error)
                                ? "bg-destructive/10 text-destructive"
                                : "bg-amber-500/10 text-amber-500"
                          )}
                        >
                          {video.downloaded ? (
                            <CheckCircle2 size={20} />
                          ) : isUndownloadableError(video.download_error) ? (
                            <AlertCircle size={20} />
                          ) : (
                            <Play size={18} className="fill-current" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold">{video.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {getVideoStatusLabel(video)} • Added {formatRelativeTime(video.created_at)}
                          </div>
                        </div>
                      </div>
                      {!video.downloaded && !isUndownloadableError(video.download_error) && (
                        <Button variant="outline" size="sm" onClick={() => handleAdHocDownload(video.id)}>
                          Download
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                  {videoDownloadFilter === "downloaded"
                    ? "No downloaded videos yet."
                    : videoDownloadFilter === "pending-download"
                      ? "No pending downloads right now."
                      : videoDownloadFilter === "undownloadable"
                        ? "No undownloadable videos right now."
                        : "No videos found for this playlist."}
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-2xl">
              <form className="space-y-6" onSubmit={handleUpdateSelectedPlaylist}>
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Title</label>
                    <input
                      type="text"
                      className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all"
                      value={editForm.title}
                      onChange={(e) => updateTitleAndFolder(setEditForm, e.target.value)}
                      placeholder="Playlist Name"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Resolution Limit</label>
                      <select
                        className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all"
                        value={editForm.resolution_limit}
                        onChange={(e) => updateEditField("resolution_limit", e.target.value)}
                      >
                        <option value="">Best</option>
                        <option value="1440">1440p</option>
                        <option value="1080">1080p</option>
                        <option value="720">720p</option>
                        <option value="480">480p</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Sync Mode</label>
                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full"
                        onClick={handleToggleSelectedPlaylistActive}
                      >
                        {selectedPlaylist.active ? "Active (Syncing)" : "Inactive (Paused)"}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="pt-6 flex items-center justify-between border-t border-border">
                  <Button type="submit" disabled={updatePlaylist.isPending}>
                    {updatePlaylist.isPending ? "Saving..." : "Save"}
                  </Button>
                  <Button variant="destructive" type="button" onClick={handleDeleteSelectedPlaylist}>
                    Remove
                  </Button>
                </div>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      <SyncPlaylistModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        playlistId={selectedPlaylistId}
        playlistTitle={selectedPlaylist.title}
        syncLanguage={syncLanguage}
        setSyncLanguage={setSyncLanguage}
      />

      <DownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        playlistId={selectedPlaylistId}
        playlistTitle={selectedPlaylist.title}
        nextBatchVideos={nextBatchVideos}
        downloadBatchSize={downloadBatchSize}
        setDownloadBatchSize={setDownloadBatchSize}
        downloadBrowser={downloadBrowser}
        setDownloadBrowser={setDownloadBrowser}
      />
    </div>
  );
}
