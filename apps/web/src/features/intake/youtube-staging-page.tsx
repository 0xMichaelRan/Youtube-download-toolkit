import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Download, Folder, FolderTree, ListPlus, User, Video } from "lucide-react";
import { intakeYouTubeUrl, type YouTubeIntakeInput, type YouTubeStageResponse } from "../../api/client";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";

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

export function YouTubeStagingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const state = location.state as StagingState | null;
  const [resolutionLimit, setResolutionLimit] = useState("1080");
  const [format, setFormat] = useState<"mp4" | "mkv" | "webm">("mp4");
  const [videoDestination, setVideoDestination] = useState<"author" | "playlist">("author");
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

  async function submitMode(mode: "video" | "playlist") {
    await intakeMutation.mutateAsync({
      ...input,
      mode,
      video_destination: mode === "video" ? videoDestination : null,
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

              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <h2 className="font-semibold">What do you want to do next?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Choose one action. Downloading or tracking starts only after this confirmation.</p>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {stage.video_title && playlistName && (
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Put this video into</div>
                      <div className="grid gap-2">
                        <button
                          type="button"
                          onClick={() => setVideoDestination("author")}
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                            videoDestination === "author"
                              ? "border-primary bg-primary/10 text-primary shadow-sm"
                              : "border-border bg-background hover:border-primary/40"
                          }`}
                        >
                          <Folder size={18} className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold">Author folder</div>
                          </div>
                          {videoDestination === "author" && <Check size={16} className="shrink-0" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoDestination("playlist")}
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                            videoDestination === "playlist"
                              ? "border-primary bg-primary/10 text-primary shadow-sm"
                              : "border-border bg-background hover:border-primary/40"
                          }`}
                        >
                          <FolderTree size={18} className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold">Playlist folder</div>
                          </div>
                          {videoDestination === "playlist" && <Check size={16} className="shrink-0" />}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="space-y-4">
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
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  {stage.video_title && (
                    <Button onClick={() => submitMode("video")} disabled={intakeMutation.isPending}>
                      <Download size={16} className="mr-2" />
                      Download this video
                    </Button>
                  )}
                  {stage.can_track_playlist && (
                    <Button variant="secondary" onClick={() => submitMode("playlist")} disabled={intakeMutation.isPending}>
                      <ListPlus size={16} className="mr-2" />
                      Track playlist
                    </Button>
                  )}
                  {stage.kind === "video" && (
                    <Button variant="outline" onClick={() => navigate("/authors")} disabled={intakeMutation.isPending}>
                      <User size={16} className="mr-2" />
                      View authors
                    </Button>
                  )}
                </div>
              </div>

              {intakeMutation.error && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <div>{intakeMutation.error.message}</div>
                  <div className="mt-1 font-medium">Try another browser cookies source.</div>
                </div>
              )}
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  );
}
