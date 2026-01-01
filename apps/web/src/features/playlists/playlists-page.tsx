import {
  CSSProperties,
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  useActivity,
  useCookieBrowsers,
  useCreatePlaylist,
  useDownloadVideo,
  useDeletePlaylist,
  useDownloadNewVideos,
  usePlaylistVideos,
  usePlaylists,
  usePickPlaylistFolder,
  useOpenPlaylistFolder,
  useRescanLibrary,
  useSyncPlaylist,
  useUpdatePlaylist,
  useVideos,
} from "./use-playlists";

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function RefreshIcon({ isSpinning }: { isSpinning?: boolean }) {
  return (
    <svg 
      className={isSpinning ? "spin" : ""} 
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}

function OverviewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="4" width="7" height="7" rx="2" />
      <rect x="13.5" y="4" width="7" height="4.5" rx="2" />
      <rect x="13.5" y="11.5" width="7" height="8.5" rx="2" />
      <rect x="3.5" y="14" width="7" height="6" rx="2" />
    </svg>
  );
}

function PlaylistIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 7.5h12" strokeLinecap="round" />
      <path d="M6 12h8" strokeLinecap="round" />
      <path d="M6 16.5h8" strokeLinecap="round" />
      <path d="M17 10.5v7.25a1.25 1.25 0 0 1-1.85 1.1l-1.3-.72a1.25 1.25 0 0 1-.65-1.1V10.5" />
    </svg>
  );
}

type FormState = {
  source_url: string;
  title: string;
  folder_name: string;
  folder_path: string;
  resolution_limit: string;
};

type PlaylistFilter = "active" | "inactive";
type DetailContentTab = "settings" | "videos";
type VideoDownloadFilter = "all" | "downloaded" | "not-downloaded";

const initialFormState: FormState = {
  source_url: "",
  title: "",
  folder_name: "",
  folder_path: "",
  resolution_limit: "720",
};

const batchSizeOptions = [1, 5, 10, 25, 50];

function formatRelativeTime(timestamp: string): string {
  const value = new Date(timestamp).getTime();
  if (Number.isNaN(value)) {
    return "Unknown";
  }

  const diffMs = value - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return formatter.format(diffMonths, "month");
  }

  const diffYears = Math.round(diffDays / 365);
  return formatter.format(diffYears, "year");
}

function toPlaylistUrl(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    const listId = url.searchParams.get("list");
    if (listId) {
      return `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
    }
  } catch {
    return sourceUrl;
  }

  return sourceUrl;
}

function isUndownloadableError(message: string | null): boolean {
  return Boolean(message?.startsWith("UNDOWNLOADABLE: "));
}

function getVideoStatusRank(video: {
  downloaded: boolean;
  download_error: string | null;
}): number {
  if (video.downloaded) {
    return 0;
  }

  if (isUndownloadableError(video.download_error)) {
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

  return "Missing";
}

export function PlaylistsPage() {
  const navigate = useNavigate();
  const { playlistId } = useParams<{ playlistId: string }>();
  const { data, isLoading, isError, error } = usePlaylists();
  const cookieBrowsers = useCookieBrowsers();
  const videos = useVideos();
  const createPlaylist = useCreatePlaylist();
  const syncPlaylist = useSyncPlaylist();
  const downloadNewVideos = useDownloadNewVideos();
  const downloadVideo = useDownloadVideo();
  const pickPlaylistFolder = usePickPlaylistFolder();
  const rescanLibrary = useRescanLibrary();
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [editForm, setEditForm] = useState<FormState>(initialFormState);
  const [playlistFilter, setPlaylistFilter] = useState<PlaylistFilter>("active");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [detailContentTab, setDetailContentTab] = useState<DetailContentTab>("settings");
  const [videoDownloadFilter, setVideoDownloadFilter] = useState<VideoDownloadFilter>("all");
  const [downloadBatchSize, setDownloadBatchSize] = useState("5");
  const [downloadBrowser, setDownloadBrowser] = useState("round-robin");
  const selectedPlaylistId = playlistId ?? null;
  const isDetailRoute = Boolean(playlistId);
  const selectedVideos = usePlaylistVideos(selectedPlaylistId);
  const selectedPlaylist = data?.items.find((playlist) => playlist.id === selectedPlaylistId) ?? null;
  
  const playlistCount = data?.items.length ?? 0;
  const activePlaylistCount = data?.items.filter((playlist) => playlist.active).length ?? 0;
  
  const totalVideosCount = selectedVideos.data?.items.length ?? 0;
  const downloadedCount = selectedVideos.data?.items.filter((video) => video.downloaded).length ?? 0;
  const failedCount =
    selectedVideos.data?.items.filter((video) => !video.downloaded && Boolean(video.download_error)).length ?? 0;
  const missingCount = Math.max(0, totalVideosCount - downloadedCount - failedCount);
  const downloadedPercent = totalVideosCount > 0 ? Math.round((downloadedCount / totalVideosCount) * 100) : 0;
  const missingPercent = totalVideosCount > 0 ? Math.round((missingCount / totalVideosCount) * 100) : 0;
  const failedPercent = totalVideosCount > 0 ? Math.round((failedCount / totalVideosCount) * 100) : 0;
  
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
      
  const downloadableVideos = sortedSelectedVideos.filter(
    (video) => !video.downloaded && !isUndownloadableError(video.download_error),
  );
  
  const filteredSelectedVideos = sortedSelectedVideos.filter((video) => {
    if (videoDownloadFilter === "downloaded") return video.downloaded;
    if (videoDownloadFilter === "not-downloaded") return !video.downloaded;
    return true;
  });
  
  const nextBatchVideos = downloadableVideos.slice(0, Number(downloadBatchSize));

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
    await syncPlaylist.mutateAsync(created.id);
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

  async function handleAdHocDownload(videoId: string) {
    if (!selectedPlaylist) return;
    await downloadVideo.mutateAsync({
      playlistId: selectedPlaylist.id,
      videoId,
      cookiesBrowser: 'round-robin',
    });
  }

  return (
    <div className={`playlist-page-redesign ${isDetailRoute ? "detail-view" : "list-view"}`}>
      {!isDetailRoute ? (
        <>
          <section className="metric-cards-grid">
            <article className="metric-card">
              <span className="metric-card-value">{playlistCount}</span>
              <span className="metric-card-label">Tracked</span>
            </article>
            <article className="metric-card accent-blue">
              <span className="metric-card-value">{activePlaylistCount}</span>
              <span className="metric-card-label">Active</span>
            </article>
            <article className="metric-card accent-yellow">
              <span className="metric-card-value">{isLoading ? "..." : "Online"}</span>
              <span className="metric-card-label">Status</span>
            </article>
            <article className="metric-card accent-red">
              <span className="metric-card-value">0</span>
              <span className="metric-card-label">Errors</span>
            </article>
          </section>

          <section className="feature-panel grid-bg">
            <div className="feature-panel-header">
              <div className="feature-panel-title">
                <h2>Playlists</h2>
                <p>Track playlists and detect new uploads automatically.</p>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  className="secondary-button"
                  onClick={() => rescanLibrary.mutate()}
                  disabled={rescanLibrary.isPending}
                >
                  <RefreshIcon isSpinning={rescanLibrary.isPending} />
                  Rescan
                </button>
                <button
                  className="primary-button"
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  <PlusIcon />
                  Add Playlist
                </button>
              </div>
            </div>

            <div className="collection-list">
              {visiblePlaylists.map((playlist) => {
                const stats = videoStatsByPlaylist.get(playlist.id) ?? { total: 0, downloaded: 0, failed: 0 };
                const downloadPercentage = stats.total > 0 ? Math.round((stats.downloaded / stats.total) * 100) : 0;

                return (
                  <div key={playlist.id} className="collection-row">
                    <div className="collection-row-left">
                      <div className="collection-row-icon" style={{ background: playlist.active ? 'var(--accent-soft)' : 'rgba(148, 163, 184, 0.1)', color: playlist.active ? 'var(--accent)' : 'var(--muted)' }}>
                        <PlaylistIcon />
                      </div>
                      <div className="collection-row-info">
                        <div className="collection-row-title">{playlist.title}</div>
                        <div className="collection-row-meta">
                          {downloadPercentage}% Downloaded • {stats.total} videos • {playlist.resolution_limit ? `${playlist.resolution_limit}p` : 'Best'}
                        </div>
                      </div>
                    </div>
                    <button
                      className="secondary-button"
                      style={{ minHeight: '32px', padding: '0 12px', fontSize: '0.85rem' }}
                      onClick={() => navigate(`/playlists/${playlist.id}`)}
                    >
                      View
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="metric-cards-grid">
            <article className="metric-card">
              <span className="metric-card-value">{totalVideosCount}</span>
              <span className="metric-card-label">Videos</span>
            </article>
            <article className="metric-card accent-blue">
              <span className="metric-card-value">{downloadedPercent}%</span>
              <span className="metric-card-label">Downloaded</span>
            </article>
            <article className="metric-card accent-yellow">
              <span className="metric-card-value">{missingPercent}%</span>
              <span className="metric-card-label">Missing</span>
            </article>
            <article className="metric-card accent-red">
              <span className="metric-card-value">{failedPercent}%</span>
              <span className="metric-card-label">Failed</span>
            </article>
          </section>

          <section className="feature-panel grid-bg">
            <div className="feature-panel-header">
              <div className="feature-panel-title">
                <Link to="/playlists" style={{ color: 'var(--accent)', fontSize: '0.9rem', fontWeight: 600, display: 'block', marginBottom: '8px' }}>← Back to Playlists</Link>
                <h2>{selectedPlaylist?.title}</h2>
                <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>{selectedPlaylist?.source_url}</p>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  className="secondary-button"
                  onClick={() => syncPlaylist.mutate(selectedPlaylist!.id)}
                  disabled={syncPlaylist.isPending}
                >
                  <RefreshIcon isSpinning={syncPlaylist.isPending} />
                  {syncPlaylist.isPending ? "Syncing..." : "Sync Now"}
                </button>
                {selectedPlaylist?.active && (
                  <button
                    className="primary-button"
                    onClick={handleOpenDownloadModal}
                  >
                    Download New
                  </button>
                )}
              </div>
            </div>

            <div className="subnavbar" style={{ padding: 0, marginBottom: '24px', borderBottom: '1px solid var(--panel-border)', height: 'auto' }}>
              <button
                className={`nav-tab ${detailContentTab === "settings" ? "active" : ""}`}
                onClick={() => setDetailContentTab("settings")}
                style={{ padding: '12px 16px' }}
              >
                Settings
              </button>
              <button
                className={`nav-tab ${detailContentTab === "videos" ? "active" : ""}`}
                onClick={() => setDetailContentTab("videos")}
                style={{ padding: '12px 16px' }}
              >
                Videos
              </button>
            </div>

            {detailContentTab === "videos" ? (
              <div className="collection-list">
                <div className="filter-row" style={{ padding: '12px 20px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--panel-border)', display: 'flex', gap: '8px' }}>
                  <button className={`filter-chip ${videoDownloadFilter === "all" ? "active" : ""}`} onClick={() => setVideoDownloadFilter("all")}>All</button>
                  <button className={`filter-chip ${videoDownloadFilter === "downloaded" ? "active" : ""}`} onClick={() => setVideoDownloadFilter("downloaded")}>Downloaded</button>
                  <button className={`filter-chip ${videoDownloadFilter === "not-downloaded" ? "active" : ""}`} onClick={() => setVideoDownloadFilter("not-downloaded")}>Missing</button>
                </div>
                {filteredSelectedVideos.map((video) => (
                  <div key={video.id} className="collection-row">
                    <div className="collection-row-left">
                      <div className="collection-row-icon" style={{ background: video.downloaded ? 'var(--accent-soft)' : 'rgba(59, 130, 246, 0.1)', color: video.downloaded ? 'var(--accent)' : '#3b82f6' }}>
                        <OverviewIcon />
                      </div>
                      <div className="collection-row-info">
                        <div className="collection-row-title">{video.title}</div>
                        <div className="collection-row-meta">
                          {getVideoStatusLabel(video)} • Added {formatRelativeTime(video.created_at)}
                        </div>
                      </div>
                    </div>
                    {!video.downloaded && !isUndownloadableError(video.download_error) && (
                      <button
                        className="secondary-button"
                        style={{ minHeight: '32px', padding: '0 12px', fontSize: '0.85rem' }}
                        onClick={() => handleAdHocDownload(video.id)}
                      >
                        Download
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="settings-form-container" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                <form className="playlist-form" onSubmit={handleUpdateSelectedPlaylist} style={{ maxWidth: '600px' }}>
                  <div className="field-grid">
                    <label className="field-span-full">
                      <span className="status-label">Title</span>
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) => updateTitleAndFolder(setEditForm, e.target.value)}
                        placeholder="Playlist Name"
                        required
                      />
                    </label>
                    <label>
                      <span className="status-label">Resolution Limit</span>
                      <select
                        value={editForm.resolution_limit}
                        onChange={(e) => updateEditField("resolution_limit", e.target.value)}
                      >
                        <option value="">Best</option>
                        <option value="1440">1440p</option>
                        <option value="1080">1080p</option>
                        <option value="720">720p</option>
                        <option value="480">480p</option>
                      </select>
                    </label>
                    <label>
                      <span className="status-label">Sync Mode</span>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={handleToggleSelectedPlaylistActive}
                        style={{ width: '100%' }}
                      >
                        {selectedPlaylist?.active ? "Active" : "Inactive"}
                      </button>
                    </label>
                  </div>
                  <div style={{ marginTop: '32px', display: 'flex', gap: '12px' }}>
                    <button type="submit" className="primary-button" disabled={updatePlaylist.isPending}>
                      {updatePlaylist.isPending ? "Saving..." : "Save Settings"}
                    </button>
                    <button type="button" className="danger-button" onClick={handleDeleteSelectedPlaylist} style={{ marginLeft: 'auto' }}>
                      Remove Playlist
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        </>
      )}

      {isDownloadModalOpen && selectedPlaylist && (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsDownloadModalOpen(false)}>
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Download batch</div>
                <h2 className="section-title" style={{ margin: '8px 0' }}>Confirm Next Download</h2>
                <p className="hint">Previewing next {nextBatchVideos.length} videos from "{selectedPlaylist.title}".</p>
              </div>
              <button className="secondary-button" type="button" onClick={() => setIsDownloadModalOpen(false)}>Close</button>
            </div>

            <div className="field-grid">
              <label>
                <span className="status-label">Batch size</span>
                <select value={downloadBatchSize} onChange={(event) => setDownloadBatchSize(event.target.value)}>
                  {batchSizeOptions.map((option) => (
                    <option key={option} value={option.toString()}>
                      {option} {option === 1 ? "video" : "videos"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="status-label">Cookies browser</span>
                <select value={downloadBrowser} onChange={(event) => setDownloadBrowser(event.target.value)}>
                  {browserOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="collection-list" style={{ marginTop: '24px', maxHeight: '300px', overflowY: 'auto' }}>
              {nextBatchVideos.length ? (
                nextBatchVideos.map((video) => (
                  <div className="collection-row" key={video.id} style={{ padding: '12px 16px' }}>
                    <div className="collection-row-left">
                      <div className="collection-row-info">
                        <div className="collection-row-title" style={{ fontSize: '0.95rem' }}>{video.title}</div>
                        <div className="collection-row-meta" style={{ fontSize: '0.8rem' }}>{video.upload_date || 'Unknown date'} · {video.video_id}</div>
                      </div>
                    </div>
                    <span className="status-label" style={{ color: 'var(--accent)' }}>Queued</span>
                  </div>
                ))
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--muted)' }}>No downloadable videos found.</div>
              )}
            </div>

            <div style={{ marginTop: '32px' }}>
              <button
                className="primary-button"
                type="button"
                disabled={downloadNewVideos.isPending || nextBatchVideos.length === 0}
                onClick={handleConfirmDownload}
              >
                {downloadNewVideos.isPending ? "Downloading..." : `Download ${nextBatchVideos.length}`}
              </button>
            </div>
          </section>
        </div>
      )}

      {isCreateModalOpen && (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsCreateModalOpen(false)}>
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">New playlist</div>
                <h2 className="section-title" style={{ margin: '8px 0' }}>Add Playlist</h2>
              </div>
              <button className="secondary-button" type="button" onClick={() => setIsCreateModalOpen(false)}>Close</button>
            </div>

            <form className="playlist-form" onSubmit={handleSubmit}>
              <div className="field-grid">
                <label className="field-span-full">
                  <span className="status-label">Playlist URL</span>
                  <input
                    required
                    type="url"
                    value={form.source_url}
                    onChange={(event) => updateField("source_url", event.target.value)}
                  />
                </label>
                <label>
                  <span className="status-label">Title</span>
                  <input
                    placeholder="Optional before sync"
                    value={form.title}
                    onChange={(event) => updateTitleAndFolder(setForm, event.target.value)}
                  />
                </label>
                <label>
                  <span className="status-label">Resolution limit</span>
                  <select
                    value={form.resolution_limit}
                    onChange={(event) => updateField("resolution_limit", event.target.value)}
                  >
                    <option value="">Best</option>
                    <option value="1440">1440p</option>
                    <option value="1080">1080p</option>
                    <option value="720">720p</option>
                    <option value="480">480p</option>
                  </select>
                </label>
              </div>
              <div style={{ marginTop: '12px' }}>
                <button className="primary-button" type="submit" disabled={createPlaylist.isPending}>
                  {createPlaylist.isPending || syncPlaylist.isPending ? "Creating..." : "Create and Sync"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
