import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, ListPlus, User, Video } from "lucide-react";
import { intakeYouTubeUrl, type YouTubeIntakeInput, type YouTubeStageResponse } from "../../api/client";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { useSettings } from "../settings/use-settings";

type StagingState = {
  stage: YouTubeStageResponse;
  input: YouTubeIntakeInput;
};

function formatDuration(seconds: number | null): string | null {
  if (!seconds) return null;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function sanitizeFolderName(value: string): string {
  const normalized = value.replace(/[\x00-\x1f<>:"/\\|?*]+/g, "-");
  return normalized.replace(/\s+/g, " ").trim().replace(/^[.\s]+|[.\s]+$/g, "") || "folder";
}

export function YouTubeStagingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const settingsQuery = useSettings();
  const state = location.state as StagingState | null;
  const [resolutionLimit, setResolutionLimit] = useState("1080");
  const [format, setFormat] = useState<"mp4" | "mkv" | "webm">("mp4");
  const duration = useMemo(() => formatDuration(state?.stage.duration_seconds ?? null), [state]);
  const intakeMutation = useMutation({
    mutationFn: intakeYouTubeUrl,
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["videos"] }),
        queryClient.invalidateQueries({ queryKey: ["authors"] }),
      ]);
      if (result.kind === "playlist" && result.playlist) {
        navigate(`/playlists/${result.playlist.id}`);
        return;
      }
      navigate("/queue");
    },
  });

  if (!state) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button variant="ghost" onClick={() => navigate("/")}>
          <ArrowLeft size={16} className="mr-2" />
          Back to Dashboard
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>No staged YouTube URL</CardTitle>
            <CardDescription>Paste a YouTube URL on the Dashboard first.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const { stage, input } = state;
  const title = stage.video_title ?? stage.playlist_title ?? "Untitled YouTube item";
  const authorName = stage.author_name ?? stage.author_id ?? "Unknown";
  const playlistName = stage.playlist_title ?? stage.playlist_id ?? null;
  const canSaveToChannel = Boolean(stage.video_title);
  const canSaveToPlaylist = stage.can_track_playlist;
  const mediaRoot = settingsQuery.data?.media_root.trim() || "media_root";
  const authorFolderName = sanitizeFolderName(authorName);
  const playlistFolderName = sanitizeFolderName(playlistName ?? "title");
  const channelPathPreview = `[${mediaRoot}/Channels/${authorFolderName}]`;
  const playlistPathPreview = `[${mediaRoot}/Playlists/${playlistFolderName}]`;

  async function submitMode(mode: "video" | "playlist") {
    await intakeMutation.mutateAsync({
      ...input,
      mode,
      resolution_limit: resolutionLimit ? Number(resolutionLimit) : null,
      format,
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-in fade-in duration-500">
      <Button variant="ghost" onClick={() => navigate("/")}>
        <ArrowLeft size={16} className="mr-2" />
        Back to Dashboard
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Review YouTube URL</h1>
        <p className="mt-2 text-muted-foreground">Confirm what you want to do next. Nothing has been downloaded yet.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[360px_1fr]">
          <div className="bg-muted/40">
            {stage.thumbnail_url ? (
              <img src={stage.thumbnail_url} alt={title} className="h-full min-h-64 w-full object-cover" />
            ) : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">
                <Video size={64} />
              </div>
            )}
          </div>
          <div>
            <CardHeader>
              <CardTitle className="text-2xl">{title}</CardTitle>
              <CardDescription className="break-all">{stage.url}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-background p-4">
                  <div className="text-xs font-semibold uppercase text-muted-foreground">Video Title</div>
                  <div className="mt-1 font-medium">{stage.video_title ?? "Not detected"}</div>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <div className="text-xs font-semibold uppercase text-muted-foreground">Author</div>
                  <div className="mt-1 font-medium">{authorName}</div>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <div className="text-xs font-semibold uppercase text-muted-foreground">Playlist</div>
                  <div className="mt-1 font-medium">{playlistName ?? "No playlist detected"}</div>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <div className="text-xs font-semibold uppercase text-muted-foreground">Duration</div>
                  <div className="mt-1 font-medium">{duration ?? "Not available"}</div>
                </div>
              </div>
            </CardContent>
          </div>
        </div>
      </Card>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle>How do you want to organize this item?</CardTitle>
          <CardDescription>
            Choose whether this video should be saved as part of a channel library or grouped under a playlist folder.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid items-stretch gap-3 sm:grid-cols-2">
            <div className="flex h-full flex-col rounded-xl border bg-background p-4">
              <div className="flex items-center gap-2">
                <Download size={16} className="text-primary" />
                <h2 className="font-semibold">Save to Channel</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Download the video into <span className="font-medium">{channelPathPreview}</span> so all videos from this creator stay together.
              </p>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                <div>Best for single videos and creator libraries.</div>
                <div>Files stay grouped by channel name.</div>
              </div>
              <Button className="mt-4 w-full" onClick={() => submitMode("video")} disabled={intakeMutation.isPending || !canSaveToChannel}>
                <Download size={16} className="mr-2" />
                Save to Channel
              </Button>
            </div>

            <div className="flex h-full flex-col rounded-xl border bg-background p-4">
              <div className="flex items-center gap-2">
                <ListPlus size={16} className="text-primary" />
                <h2 className="font-semibold">Save to Playlist</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Track or download this item into <span className="font-medium">{playlistPathPreview}</span> to keep a collection together.
              </p>
              <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                <div>Best for curated lists and series.</div>
                <div>Files stay grouped by playlist name.</div>
              </div>
              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => submitMode("playlist")}
                disabled={intakeMutation.isPending || !canSaveToPlaylist}
              >
                <ListPlus size={16} className="mr-2" />
                Save to Playlist
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-background p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="staging-resolution-limit">
                  Resolution
                </label>
                <select
                  id="staging-resolution-limit"
                  value={resolutionLimit}
                  onChange={(event) => setResolutionLimit(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-all focus:ring-1 focus:ring-ring"
                >
                  <option value="">Best available</option>
                  <option value="2160">2160p</option>
                  <option value="1440">1440p</option>
                  <option value="1080">1080p</option>
                  <option value="720">720p</option>
                  <option value="480">480p</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="staging-format">
                  Format
                </label>
                <select
                  id="staging-format"
                  value={format}
                  onChange={(event) => setFormat(event.target.value as "mp4" | "mkv" | "webm")}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-all focus:ring-1 focus:ring-ring"
                >
                  <option value="mp4">mp4</option>
                  <option value="mkv">mkv</option>
                  <option value="webm">webm</option>
                </select>
              </div>
            </div>
          </div>

          {stage.kind === "video" && (
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => navigate("/authors")} disabled={intakeMutation.isPending}>
                <User size={16} className="mr-2" />
                Browse authors
              </Button>
            </div>
          )}

          {intakeMutation.error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <div>{intakeMutation.error.message}</div>
              <div className="mt-1 font-medium">Try another browser cookies source.</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
