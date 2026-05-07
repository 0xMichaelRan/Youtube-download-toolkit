export type HealthResponse = {
  status: string;
  app: string;
  environment: string;
};

export type Playlist = {
  id: string;
  source_url: string;
  playlist_id: string | null;
  title: string;
  folder_name: string;
  folder_path: string;
  use_title_as_folder: boolean;
  sync_language: string;
  resolution_limit: number | null;
  active: boolean;
  last_downloaded_at: string | null;
  last_checked_at: string | null;
  last_synced_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PlaylistListResponse = {
  items: Playlist[];
};

export type PlaylistVideo = {
  id: string;
  playlist_id: string;
  video_id: string;
  title: string;
  upload_date: string | null;
  duration_seconds: number | null;
  webpage_url: string;
  thumbnail_url: string | null;
  local_path: string | null;
  downloaded: boolean;
  download_error: string | null;
  downloaded_at: string | null;
  last_seen_at: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type PlaylistVideoListResponse = {
  items: PlaylistVideo[];
};

export type CreatePlaylistInput = {
  source_url: string;
  title: string;
  folder_name: string;
  folder_path?: string;
  sync_language?: string;
  resolution_limit: number | null;
  active: boolean;
  playlist_id?: string | null;
};

export type UpdatePlaylistInput = Partial<CreatePlaylistInput>;

export type CookieBrowserOption = {
  value: string;
  label: string;
};

export type CookieBrowserAvailabilityResponse = {
  options: CookieBrowserOption[];
};

export type SyncPlaylistResponse = {
  playlist_id: string;
  title: string;
  new_videos: number;
  total_videos: number;
  matched_local_videos: number;
  unmatched_local_files: string[];
};

export type DownloadNewResponse = {
  playlist_id: string;
  title: string;
  attempted_videos: number;
  downloaded_videos: number;
  failed_videos: number;
};

export type Channel = {
  id: string;
  source_url: string;
  channel_id: string | null;
  title: string;
  folder_name: string;
  folder_path: string;
  active: boolean;
  last_downloaded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ChannelVideo = {
  id: string;
  channel_id: string;
  video_id: string;
  title: string;
  upload_date: string | null;
  duration_seconds: number | null;
  webpage_url: string;
  thumbnail_url: string | null;
  local_path: string | null;
  downloaded: boolean;
  download_error: string | null;
  downloaded_at: string | null;
  metadata_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type ChannelListResponse = {
  items: Channel[];
};

export type ChannelVideoListResponse = {
  items: ChannelVideo[];
};

export type AppSettings = {
  media_root: string;
  default_cookies_browser: string | null;
  updated_at: string | null;
};

export type UpdateAppSettingsInput = {
  media_root: string;
  default_cookies_browser?: string | null;
};

export type AppSettingsPickFolderResponse = {
  selected_path: string | null;
};

export type SettingsSyncStats = {
  playlists_present: number;
  channels_present: number;
  playlist_videos_present: number;
  last_synced_at: string | null;
};

export type SettingsSyncResponse = SettingsSyncStats & {
  matched_videos: number;
  relinked_videos: number;
  missing_videos: number;
  unchanged_videos: number;
};

export type YouTubeIntakeInput = {
  url: string;
  resolution_limit: number | null;
  cookies_browser?: string | null;
  mode?: "video" | "playlist" | null;
};

export type YouTubeStageResponse = {
  kind: "video" | "playlist";
  url: string;
  video_title: string | null;
  video_id: string | null;
  playlist_title: string | null;
  playlist_id: string | null;
  channel_name: string | null;
  channel_id: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  can_track_playlist: boolean;
};

export type YouTubeIntakeResponse = {
  kind: "playlist" | "channel";
  playlist: Playlist | null;
  channel: Channel | null;
  video: ChannelVideo | null;
  downloaded_videos: number;
  failed_videos: number;
};

export type LibraryRescanResponse = {
  playlists_scanned: number;
  channels_scanned: number;
  folders_created: number;
  files_scanned: number;
  relinked_videos: number;
  missing_videos: number;
  unchanged_videos: number;
};

export type Activity = {
  status: string;
  operation: string | null;
  is_active: boolean;
  playlist_id: string | null;
  playlist_title: string | null;
  video_id: string | null;
  video_title: string | null;
  cookies_browser: string | null;
  message: string | null;
  items_completed: number;
  items_total: number | null;
  started_at: string | null;
  updated_at: string | null;
  finished_at: string | null;
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8001/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!response.ok) {
    let message = `API request failed: ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) {
        message = payload.detail;
      }
    } catch {
      // Keep the status-based fallback when the response is not JSON.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/health");
}

fetchHealth.endpoint = `${API_BASE_URL}/health`;

export function activityStreamUrl(): string {
  return `${API_BASE_URL}/activity/stream`;
}

export async function fetchActivity(): Promise<Activity> {
  return request<Activity>("/activity");
}

export async function fetchPlaylists(): Promise<PlaylistListResponse> {
  return request<PlaylistListResponse>("/playlists");
}

export async function fetchCookieBrowsers(): Promise<CookieBrowserAvailabilityResponse> {
  return request<CookieBrowserAvailabilityResponse>("/playlists/cookie-browsers");
}

export async function fetchChannels(): Promise<ChannelListResponse> {
  return request<ChannelListResponse>("/channels");
}

export async function fetchChannelVideos(channelId: string): Promise<ChannelVideoListResponse> {
  return request<ChannelVideoListResponse>(`/channels/${channelId}/videos`);
}

export async function fetchSettings(): Promise<AppSettings> {
  return request<AppSettings>("/settings");
}

export async function updateSettings(
  input: UpdateAppSettingsInput
): Promise<AppSettings> {
  return request<AppSettings>("/settings", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function pickSettingsFolder(): Promise<AppSettingsPickFolderResponse> {
  return request<AppSettingsPickFolderResponse>("/settings/pick-folder", {
    method: "POST",
  });
}

export async function openSettingsFolder(folderName: "playlists" | "channels"): Promise<void> {
  return request<void>(`/settings/open-folder/${folderName}`, {
    method: "POST",
  });
}

export async function fetchSettingsSync(): Promise<SettingsSyncStats> {
  return request<SettingsSyncStats>("/settings/sync");
}

export async function syncSettings(): Promise<SettingsSyncResponse> {
  return request<SettingsSyncResponse>("/settings/sync", {
    method: "POST",
  });
}

export async function stageYouTubeUrl(input: YouTubeIntakeInput): Promise<YouTubeStageResponse> {
  return request<YouTubeStageResponse>("/intake/youtube-url/stage", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function intakeYouTubeUrl(input: YouTubeIntakeInput): Promise<YouTubeIntakeResponse> {
  return request<YouTubeIntakeResponse>("/intake/youtube-url", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function createPlaylist(input: CreatePlaylistInput): Promise<Playlist> {
  return request<Playlist>("/playlists", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function syncPlaylist(playlistId: string, language?: string): Promise<SyncPlaylistResponse> {
  return request<SyncPlaylistResponse>(`/playlists/${playlistId}/sync`, {
    method: "POST",
    body: JSON.stringify({ language }),
  });
}

export async function fetchPlaylistVideos(playlistId: string): Promise<PlaylistVideoListResponse> {
  return request<PlaylistVideoListResponse>(`/playlists/${playlistId}/videos`);
}

export async function fetchAllPlaylistVideos(): Promise<PlaylistVideoListResponse> {
  return request<PlaylistVideoListResponse>("/playlist-videos");
}

export async function openPlaylistFolder(playlistId: string): Promise<void> {
  return request<void>(`/playlists/${playlistId}/open-folder`, {
    method: "POST",
  });
}

export async function downloadNewVideos(
  playlistId: string,
  batchSize: number,
  cookiesBrowser: string | null,
): Promise<DownloadNewResponse> {
  return request<DownloadNewResponse>(`/playlists/${playlistId}/download-new`, {
    method: "POST",
    body: JSON.stringify({ batch_size: batchSize, cookies_browser: cookiesBrowser }),
  });
}

export async function downloadVideo(
  playlistId: string,
  videoId: string,
  cookiesBrowser: string | null,
): Promise<DownloadNewResponse> {
  return request<DownloadNewResponse>(`/playlists/${playlistId}/videos/${videoId}/download`, {
    method: "POST",
    body: JSON.stringify({ cookies_browser: cookiesBrowser }),
  });
}

export async function updatePlaylist(
  playlistId: string,
  input: UpdatePlaylistInput,
): Promise<Playlist> {
  return request<Playlist>(`/playlists/${playlistId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  await request<void>(`/playlists/${playlistId}`, {
    method: "DELETE",
  });
}

export async function rescanLibrary(): Promise<LibraryRescanResponse> {
  return request<LibraryRescanResponse>("/library/rescan", {
    method: "POST",
  });
}
