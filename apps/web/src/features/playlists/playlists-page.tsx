import {
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { 
  Plus, 
  RefreshCw, 
  ListMusic, 
  ArrowLeft, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink,
  MoreVertical,
  Settings as SettingsIcon,
  Video as VideoIcon
} from "lucide-react";

import {
  formatRelativeTime,
  isUndownloadableError,
} from "../../utils";
import {
  useCookieBrowsers,
  useCreatePlaylist,
  useDownloadVideo,
  useDeletePlaylist,
  useDownloadNewVideos,
  usePlaylistVideos,
  usePlaylists,
  useRescanLibrary,
  useSyncPlaylist,
  useUpdatePlaylist,
  useVideos,
} from "./use-playlists";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { cn } from "../../utils/ui";

type FormState = {
  source_url: string;
  title: string;
  folder_name: string;
  folder_path: string;
  resolution_limit: string;
};

type PlaylistFilter = "active" | "inactive";
type DetailContentTab = "settings" | "videos";
type VideoDownloadFilter = "all" | "downloaded" | "pending-download" | "undownloadable";
type SyncLanguage = "en" | "zh-CN";

const initialFormState: FormState = {
  source_url: "",
  title: "",
  folder_name: "",
  folder_path: "",
  resolution_limit: "720",
};

const batchSizeOptions = [1, 5, 10, 25, 50];

function getVideoStatusRank(video: {
  downloaded: boolean;
  download_error: string | null;
}): number {
  if (video.downloaded) {
    return 0;
  }

  if (!isUndownloadableError(video.download_error)) {
    return 1;
  }

  return 2;
}

function getVideoStatusLabel(video: {
  downloaded: boolean;
  download_error: string | null;
}): string {
  if (video.downloaded) {
    return "Downloaded";
  }

  if (isUndownloadableError(video.download_error)) {
    return "Undownloadable";
  }

  return "Pending download";
}

export function PlaylistsPage() {
  const navigate = useNavigate();
  const { playlistId } = useParams<{ playlistId: string }>();
  const { data, isLoading } = usePlaylists();
  const cookieBrowsers = useCookieBrowsers();
  const videos = useVideos();
  const createPlaylist = useCreatePlaylist();
  const syncPlaylist = useSyncPlaylist();
  const downloadNewVideos = useDownloadNewVideos();
  const downloadVideo = useDownloadVideo();
  const rescanLibrary = useRescanLibrary();
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [editForm, setEditForm] = useState<FormState>(initialFormState);
  const [playlistFilter, setPlaylistFilter] = useState<PlaylistFilter>("active");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [detailContentTab, setDetailContentTab] = useState<DetailContentTab>("videos");
  const [videoDownloadFilter, setVideoDownloadFilter] = useState<VideoDownloadFilter>("all");
  const [downloadBatchSize, setDownloadBatchSize] = useState("5");
  const [downloadBrowser, setDownloadBrowser] = useState("round-robin");
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [syncLanguage, setSyncLanguage] = useState<SyncLanguage>("en");
  const selectedPlaylistId = playlistId ?? null;
  const isDetailRoute = Boolean(playlistId);
  const selectedVideos = usePlaylistVideos(selectedPlaylistId);
  const selectedPlaylist = data?.items.find((playlist) => playlist.id === selectedPlaylistId) ?? null;
  
  const playlistCount = data?.items.length ?? 0;
  const activePlaylistCount = data?.items.filter((playlist) => playlist.active).length ?? 0;
  
  const totalVideosCount = selectedVideos.data?.items.length ?? 0;
  const downloadedCount = selectedVideos.data?.items.filter((video) => video.downloaded).length ?? 0;
  const undownloadableCount =
    selectedVideos.data?.items.filter(
      (video) => !video.downloaded && isUndownloadableError(video.download_error),
    ).length ?? 0;
  const pendingDownloadCount = Math.max(0, totalVideosCount - downloadedCount - undownloadableCount);
  const downloadedPercent = totalVideosCount > 0 ? Math.round((downloadedCount / totalVideosCount) * 100) : 0;
  const pendingDownloadPercent =
    totalVideosCount > 0 ? Math.round((pendingDownloadCount / totalVideosCount) * 100) : 0;
  const undownloadablePercent =
    totalVideosCount > 0 ? Math.round((undownloadableCount / totalVideosCount) * 100) : 0;
  
  const videoStatsByPlaylist = new Map<string, { total: number; downloaded: number; failed: number }>();
  const visiblePlaylists =
    data?.items.filter((playlist) => (playlistFilter === "active" ? playlist.active : !playlist.active)) ?? [];
  
  const browserOptions = cookieBrowsers.data?.options ?? [];
  
  const sortedSelectedVideos =
    selectedVideos.data?.items
      .slice()
      .sort((left, right) => {
        const statusDifference = getVideoStatusRank(left) - getVideoStatusRank(right);
        if (statusDifference !== 0) {
          return statusDifference;
        }
        return 0;
      }) ?? [];
      
  const pendingDownloadVideos = sortedSelectedVideos.filter(
    (video) => !video.downloaded && !isUndownloadableError(video.download_error),
  );
  const undownloadableVideos = sortedSelectedVideos.filter(
    (video) => !video.downloaded && isUndownloadableError(video.download_error),
  );
  
  const filteredSelectedVideos = sortedSelectedVideos.filter((video) => {
    if (videoDownloadFilter === "downloaded") return video.downloaded;
    if (videoDownloadFilter === "pending-download") return !video.downloaded && !isUndownloadableError(video.download_error);
    if (videoDownloadFilter === "undownloadable") return !video.downloaded && isUndownloadableError(video.download_error);
    return true;
  });
  
  const nextBatchVideos = pendingDownloadVideos.slice(0, Number(downloadBatchSize));

  videos.data?.items.forEach((video) => {
    const current = videoStatsByPlaylist.get(video.playlist_id) ?? { total: 0, downloaded: 0, failed: 0 };
    current.total += 1;
    if (video.downloaded) current.downloaded += 1;
    if (!video.downloaded && video.download_error) current.failed += 1;
    videoStatsByPlaylist.set(video.playlist_id, current);
  });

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

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateEditField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setEditForm((current) => ({ ...current, [field]: value }));
  }

  function updateTitleAndFolder(
    updater: Dispatch<SetStateAction<FormState>>,
    title: string,
  ) {
    updater((current) => ({ ...current, title, folder_name: title }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = await createPlaylist.mutateAsync({
      source_url: form.source_url.trim(),
      title: form.title.trim(),
      folder_name: form.title.trim(),
      folder_path: form.folder_path.trim() || undefined,
      resolution_limit: form.resolution_limit ? Number(form.resolution_limit) : null,
      active: true,
      playlist_id: null,
    });
    await syncPlaylist.mutateAsync({ playlistId: created.id, language: "en" });
    setForm(initialFormState);
    setIsCreateModalOpen(false);
    navigate(`/playlists/${created.id}`);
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

  async function handleConfirmDownload() {
    if (!selectedPlaylist) return;
    await downloadNewVideos.mutateAsync({
      playlistId: selectedPlaylist.id,
      batchSize: Number(downloadBatchSize),
      cookiesBrowser: downloadBrowser,
    });
    setIsDownloadModalOpen(false);
  }

  function handleOpenSyncModal() {
    setSyncLanguage("en");
    setIsSyncModalOpen(true);
  }

  async function handleConfirmSync() {
    if (!selectedPlaylist) return;
    await syncPlaylist.mutateAsync({
      playlistId: selectedPlaylist.id,
      language: syncLanguage,
    });
    setIsSyncModalOpen(false);
  }

  async function handleAdHocDownload(videoId: string) {
    if (!selectedPlaylist) return;
    await downloadVideo.mutateAsync({
      playlistId: selectedPlaylist.id,
      videoId,
      cookiesBrowser: 'round-robin',
    });
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {!isDetailRoute ? (
        <>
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
                {visiblePlaylists.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    No playlists found. Add one to get started.
                  </div>
                ) : (
                  visiblePlaylists.map((playlist) => {
                    const stats = videoStatsByPlaylist.get(playlist.id) ?? { total: 0, downloaded: 0, failed: 0 };
                    const downloadPercentage = stats.total > 0 ? Math.round((stats.downloaded / stats.total) * 100) : 0;

                    return (
                      <div key={playlist.id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center",
                            playlist.active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>
                            <ListMusic size={20} />
                          </div>
                          <div>
                            <div className="font-semibold flex items-center gap-2">
                              {playlist.title}
                              {playlist.active && <Badge variant="success" className="h-4 px-1 text-[10px]">Active</Badge>}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-2">
                              <span>{stats.total} videos</span>
                              <span>•</span>
                              <span>{downloadPercentage}% Downloaded</span>
                              <span>•</span>
                              <span>{playlist.resolution_limit ? `${playlist.resolution_limit}p` : 'Best Quality'}</span>
                            </div>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/playlists/${playlist.id}`)}>
                          View
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-6">
            <Link to="/playlists" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit">
              <ArrowLeft size={16} />
              Back to Playlists
            </Link>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{selectedPlaylist?.title}</h1>
                <p className="text-muted-foreground mt-2 flex items-center gap-2">
                  {selectedPlaylist?.source_url}
                  <ExternalLink size={14} className="cursor-pointer hover:text-foreground" />
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={handleOpenSyncModal}
                  disabled={syncPlaylist.isPending}
                >
                  <RefreshCw size={16} className={cn("mr-2", syncPlaylist.isPending && "animate-spin")} />
                  {syncPlaylist.isPending ? "Syncing..." : "Sync"}
                </Button>
                {selectedPlaylist?.active && (
                  <Button
                    variant="outline"
                    disabled={pendingDownloadCount === 0}
                    onClick={handleOpenDownloadModal}
                  >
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
                <div className="text-2xl font-bold text-amber-500">{pendingDownloadPercent}%</div>
                <p className="text-sm text-muted-foreground mt-1">Pending download</p>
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
                    detailContentTab === "videos" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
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
                    detailContentTab === "settings" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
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
                    <Button variant={videoDownloadFilter === "all" ? "secondary" : "ghost"} size="sm" onClick={() => setVideoDownloadFilter("all")}>All ({totalVideosCount})</Button>
                    <Button variant={videoDownloadFilter === "downloaded" ? "secondary" : "ghost"} size="sm" onClick={() => setVideoDownloadFilter("downloaded")}>Downloaded ({downloadedCount})</Button>
                    <Button variant={videoDownloadFilter === "pending-download" ? "secondary" : "ghost"} size="sm" onClick={() => setVideoDownloadFilter("pending-download")}>Pending download ({pendingDownloadCount})</Button>
                    <Button variant={videoDownloadFilter === "undownloadable" ? "secondary" : "ghost"} size="sm" onClick={() => setVideoDownloadFilter("undownloadable")}>Undownloadable ({undownloadableCount})</Button>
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
                        These {undownloadableVideos.length} item(s) are blocked, private, members-only, or otherwise unavailable right now.
                      </div>
                    </div>
                  )}

                  {filteredSelectedVideos.length ? (
                    <div className="rounded-md border divide-y">
                      {filteredSelectedVideos.map((video) => (
                        <div key={video.id} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-10 h-10 rounded-lg flex items-center justify-center",
                              video.downloaded ? "bg-emerald-500/10 text-emerald-500" : isUndownloadableError(video.download_error) ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-500"
                            )}>
                              {video.downloaded ? <CheckCircle2 size={20} /> : isUndownloadableError(video.download_error) ? <AlertCircle size={20} /> : <Play size={18} className="fill-current" />}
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
                            {selectedPlaylist?.active ? "Active (Syncing)" : "Inactive (Paused)"}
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
        </>
      )}

      {/* Modern Modals would be implemented here using Radix/Shadcn Dialog primitive */}
      {/* For now keeping existing logic but with improved styles */}
      {isSyncModalOpen && selectedPlaylist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsSyncModalOpen(false)}>
          <Card className="w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>Sync Playlist</CardTitle>
              <CardDescription>Choose language for video titles from "{selectedPlaylist.title}".</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Language</label>
                <select
                  className="w-full h-10 px-3 rounded-md border border-input bg-background outline-none text-sm"
                  value={syncLanguage}
                  onChange={(event) => setSyncLanguage(event.target.value as SyncLanguage)}
                >
                  <option value="en">English (US)</option>
                  <option value="zh-CN">Chinese (Simplified)</option>
                </select>
              </div>
            </CardContent>
            <div className="p-6 pt-0 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setIsSyncModalOpen(false)}>Cancel</Button>
              <Button
                disabled={syncPlaylist.isPending}
                onClick={handleConfirmSync}
              >
                {syncPlaylist.isPending ? "Syncing..." : "Sync"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {isDownloadModalOpen && selectedPlaylist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsDownloadModalOpen(false)}>
          <Card className="w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>Confirm Download</CardTitle>
              <CardDescription>Previewing the next {nextBatchVideos.length} videos from "{selectedPlaylist.title}".</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Batch Size</label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-input bg-background outline-none text-sm"
                    value={downloadBatchSize}
                    onChange={(event) => setDownloadBatchSize(event.target.value)}
                  >
                    {batchSizeOptions.map((option) => (
                      <option key={option} value={option.toString()}>
                        {option} {option === 1 ? "video" : "videos"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase text-muted-foreground">Browser Cookies</label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-input bg-background outline-none text-sm"
                    value={downloadBrowser}
                    onChange={(event) => setDownloadBrowser(event.target.value)}
                  >
                    {browserOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto border rounded-md divide-y">
                {nextBatchVideos.length ? (
                  nextBatchVideos.map((video) => (
                    <div className="p-3 flex items-center justify-between hover:bg-muted/50 transition-colors" key={video.id}>
                      <div className="truncate pr-4 text-sm font-medium">{video.title}</div>
                      <Badge variant="outline">Queued</Badge>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground text-sm">No downloadable videos found.</div>
                )}
              </div>
            </CardContent>
            <div className="p-6 pt-0 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setIsDownloadModalOpen(false)}>Cancel</Button>
              <Button
                disabled={downloadNewVideos.isPending || nextBatchVideos.length === 0}
                onClick={handleConfirmDownload}
              >
                {downloadNewVideos.isPending ? "Downloading..." : `Download ${nextBatchVideos.length}`}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsCreateModalOpen(false)}>
          <Card className="w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>Add New Playlist</CardTitle>
              <CardDescription>Track a new YouTube playlist for automatic syncing.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Playlist URL</label>
                  <input
                    required
                    type="url"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all"
                    placeholder="https://www.youtube.com/playlist?list=..."
                    value={form.source_url}
                    onChange={(event) => updateField("source_url", event.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Custom Title (Optional)</label>
                    <input
                      className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all"
                      placeholder="My Collection"
                      value={form.title}
                      onChange={(event) => updateTitleAndFolder(setForm, event.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Resolution Limit</label>
                    <select
                      className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all"
                      value={form.resolution_limit}
                      onChange={(event) => updateField("resolution_limit", event.target.value)}
                    >
                      <option value="">Best</option>
                      <option value="1440">1440p</option>
                      <option value="1080">1080p</option>
                      <option value="720">720p</option>
                      <option value="480">480p</option>
                    </select>
                  </div>
                </div>
              </CardContent>
              <div className="p-6 pt-0 flex justify-end gap-3">
                <Button variant="ghost" type="button" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createPlaylist.isPending || syncPlaylist.isPending}>
                  {createPlaylist.isPending || syncPlaylist.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
