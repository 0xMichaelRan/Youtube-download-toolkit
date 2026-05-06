import { Dispatch, FormEvent, SetStateAction, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  RefreshCw,
  ArrowLeft,
  Play,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  FolderOpen,
  Info,
  Settings as SettingsIcon,
  Video as VideoIcon,
} from "lucide-react";
import { formatRelativeTime, isUndownloadableError } from "../../utils";
import {
  useDeletePlaylist,
  useDownloadVideo,
  useDownloadNewVideos,
  useOpenPlaylistFolder,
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

function TooltipIcon({ content }: { content: string }) {
  return (
    <span className="relative group">
      <Info
        size={13}
        className="text-muted-foreground/40 hover:text-muted-foreground cursor-help transition-colors"
      />
      <span className="absolute left-0 bottom-full mb-2 w-60 rounded-lg border border-border bg-popover text-popover-foreground text-xs px-3 py-2 shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50 leading-relaxed">
        {content}
      </span>
    </span>
  );
}

export function PlaylistDetailPage() {
  const navigate = useNavigate();
  const { playlistId } = useParams<{ playlistId: string }>();
  const { data } = usePlaylists();
  const syncPlaylist = useSyncPlaylist();
  const downloadNewVideos = useDownloadNewVideos();
  const downloadVideo = useDownloadVideo();
  const openPlaylistFolder = useOpenPlaylistFolder();
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();

  const [editForm, setEditForm] = useState<FormState>(initialFormState);
  const [detailContentTab, setDetailContentTab] = useState<DetailContentTab>("videos");
  const [videoDownloadFilter, setVideoDownloadFilter] = useState<VideoDownloadFilter>("all");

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

  const sortedSelectedVideos =
    selectedVideos.data?.items
      .slice()
      .sort((left, right) => {
        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime();
      }) ?? [];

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
      sync_language: selectedPlaylist.sync_language as SyncLanguage,
      resolution_limit: selectedPlaylist.resolution_limit?.toString() ?? "",
    });
  }, [selectedPlaylist]);

  function updateEditField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setEditForm((current) => ({ ...current, [field]: value }));
  }

  function updateTitleAndFolder(updater: Dispatch<SetStateAction<FormState>>, title: string) {
    updater((current) => ({ ...current, title, folder_name: title }));
  }

  async function handleSyncSelectedPlaylist() {
    if (!selectedPlaylist) return;
    await syncPlaylist.mutateAsync({
      playlistId: selectedPlaylist.id,
      language: selectedPlaylist.sync_language,
    });
  }

  const hasEditChanges =
    editForm.title.trim() !== selectedPlaylist?.title.trim() ||
    editForm.folder_path.trim() !== (selectedPlaylist?.folder_path ?? "").trim() ||
    editForm.sync_language !== selectedPlaylist?.sync_language ||
    editForm.resolution_limit !== (selectedPlaylist?.resolution_limit?.toString() ?? "");

  async function handleUpdateSelectedPlaylist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlaylistId) return;
    await updatePlaylist.mutateAsync({
      playlistId: selectedPlaylistId,
      input: {
        title: editForm.title.trim(),
        folder_name: editForm.title.trim(),
        folder_path: editForm.folder_path.trim() || undefined,
        sync_language: editForm.sync_language,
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

  async function handleAdHocDownload(videoId: string) {
    if (!selectedPlaylist) return;
    await downloadVideo.mutateAsync({
      playlistId: selectedPlaylist.id,
      videoId,
      cookiesBrowser: "round-robin",
    });
  }

  async function handleDownloadAllPendingVideos() {
    if (!selectedPlaylist || pendingDownloadCount === 0) return;
    await downloadNewVideos.mutateAsync({
      playlistId: selectedPlaylist.id,
      batchSize: pendingDownloadCount,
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
            <Button
              variant="outline"
              onClick={() => openPlaylistFolder.mutate(selectedPlaylist.id)}
              disabled={openPlaylistFolder.isPending}
            >
              <FolderOpen size={16} className="mr-2" />
              Open Folder
            </Button>
            <Button variant="outline" onClick={handleSyncSelectedPlaylist} disabled={syncPlaylist.isPending}>
              <RefreshCw size={16} className={cn("mr-2", syncPlaylist.isPending && "animate-spin")} />
              {syncPlaylist.isPending ? "Syncing..." : "Sync"}
            </Button>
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
            <div className="text-2xl font-bold text-primary">
              {downloadedCount}/{totalVideosCount}
            </div>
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
            <div className="text-2xl font-bold text-destructive">
              {undownloadableCount}/{totalVideosCount}
            </div>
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
                  <Button
                    variant="outline"
                    onClick={handleDownloadAllPendingVideos}
                    disabled={downloadNewVideos.isPending || pendingDownloadCount === 0}
                  >
                    {downloadNewVideos.isPending ? "Downloading..." : `Download all (${pendingDownloadCount})`}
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
                      {!video.downloaded && (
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
            <div className="max-w-2xl space-y-4">

              {/* Sync Mode — fires immediately, always interactive */}
              <div className="rounded-xl border border-border bg-secondary/20">
                <div className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Sync</span>
                    <TooltipIcon content="Takes effect immediately, no Save needed. Active — new videos are tracked and syncs run. Paused — syncs skipped, existing data preserved." />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "text-xs font-medium transition-colors",
                      selectedPlaylist.active ? "text-emerald-500" : "text-muted-foreground"
                    )}>
                      {selectedPlaylist.active ? "Active" : "Paused"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={selectedPlaylist.active}
                      onClick={handleToggleSelectedPlaylistActive}
                      disabled={updatePlaylist.isPending}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50",
                        selectedPlaylist.active ? "bg-primary" : "bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 my-1",
                          selectedPlaylist.active ? "translate-x-6" : "translate-x-1"
                        )}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Editable fields — greyed out when playlist is paused */}
              <form
                className={cn(
                  "space-y-4 transition-opacity duration-200",
                  !selectedPlaylist.active && "opacity-40 pointer-events-none select-none"
                )}
                onSubmit={handleUpdateSelectedPlaylist}
              >
                {/* General */}
                <div className="rounded-xl border border-border bg-secondary/20">
                  <div className="px-5 py-3.5 border-b border-border/60 flex items-center gap-2">
                    <h3 className="text-sm font-semibold">General</h3>
                    <TooltipIcon content="Playlist Title is also the folder name. Click on Sync button to relink existing files. Resolution applies to future downloads only." />
                  </div>
                  <div className="px-5 py-4 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Playlist Title</label>
                      <input
                        type="text"
                        className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all text-sm"
                        value={editForm.title}
                        onChange={(e) => updateTitleAndFolder(setEditForm, e.target.value)}
                        placeholder="Playlist Name"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Sync language</label>
                      <select
                        className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all text-sm"
                        value={editForm.sync_language}
                        onChange={(e) => updateEditField("sync_language", e.target.value as SyncLanguage)}
                      >
                        <option value="en">English (US)</option>
                        <option value="zh-CN">Chinese (Simplified)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Resolution Limit</label>
                      <select
                        className="w-full h-10 px-3 rounded-md border border-input bg-background focus:ring-1 focus:ring-ring outline-none transition-all text-sm"
                        value={editForm.resolution_limit}
                        onChange={(e) => updateEditField("resolution_limit", e.target.value)}
                      >
                        <option value="">Best available</option>
                        <option value="1440">1440p</option>
                        <option value="1080">1080p</option>
                        <option value="720">720p</option>
                        <option value="480">480p</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Save */}
                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    disabled={updatePlaylist.isPending || !selectedPlaylist.active || !hasEditChanges}
                    className="min-w-28"
                  >
                    {updatePlaylist.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </form>

              {/* Danger Zone — always interactive */}
              <div className="rounded-xl border border-destructive/30 bg-destructive/5">
                <div className="px-5 py-3.5 border-b border-destructive/20 flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-destructive">Danger Zone</h3>
                  <TooltipIcon content="Removes the playlist and all video records from the database. Files on disk are not deleted." />
                </div>
                <div className="px-5 py-4 flex items-center justify-between gap-4">
                  <p className="text-sm font-medium">Remove this playlist</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    type="button"
                    className="shrink-0"
                    onClick={handleDeleteSelectedPlaylist}
                    disabled={deletePlaylist.isPending}
                  >
                    Remove
                  </Button>
                </div>
              </div>

            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
