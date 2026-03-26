import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FolderCog,
  RefreshCcw,
  User,
  Users,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { formatRelativeTime, isUndownloadableError } from "../../utils";
import { cn } from "../../utils/ui";
import { useChannelVideos, useChannels } from "./use-channels";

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

  return "Queued";
}

export function ChannelsPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useChannels();
  const channels = data?.items ?? [];
  const activeChannels = channels.filter((channel) => channel.active);
  const channelVideoQueries = useChannelVideos(channels);
  const videosByChannel = useMemo(
    () => new Map(channels.map((channel, index) => [channel.id, channelVideoQueries[index]?.data?.items ?? []])),
    [channelVideoQueries, channels],
  );
  const totalVideos = Array.from(videosByChannel.values()).reduce((total, videos) => total + videos.length, 0);
  const downloadedVideos = Array.from(videosByChannel.values()).reduce(
    (total, videos) => total + videos.filter((video) => video.downloaded).length,
    0,
  );
  const failedVideos = Array.from(videosByChannel.values()).reduce(
    (total, videos) => total + videos.filter((video) => video.download_error).length,
    0,
  );
  const inactiveChannels = channels.length - activeChannels.length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Channels</h1>
          <p className="mt-2 text-muted-foreground">
            Track YouTube channels and keep their downloads organized in the same structure as playlists.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate("/settings") }>
            <FolderCog size={16} className="mr-2" />
            Settings
          </Button>
          <Button onClick={() => navigate("/") }>
            <ArrowRight size={16} className="mr-2" />
            Open dashboard
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-border/60 bg-card/80 backdrop-blur">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{isLoading ? "..." : channels.length}</div>
            <p className="mt-1 text-sm text-muted-foreground">Tracked Channels</p>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-card/80 backdrop-blur">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">{isLoading ? "..." : activeChannels.length}</div>
            <p className="mt-1 text-sm text-muted-foreground">Active Monitoring</p>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-card/80 backdrop-blur">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalVideos}</div>
            <p className="mt-1 text-sm text-muted-foreground">Channel Videos</p>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-card/80 backdrop-blur">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-destructive">{inactiveChannels}</div>
            <p className="mt-1 text-sm text-muted-foreground">Paused Channels</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-border/60 bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle>Tracked channels</CardTitle>
            <CardDescription>Channels discovered from the dashboard intake flow appear here automatically.</CardDescription>
          </CardHeader>
          <CardContent>
            {channels.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 px-6 py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Users size={24} />
                </div>
                <h3 className="text-lg font-semibold">No channels tracked yet</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  Paste a YouTube URL on the Dashboard and the channel will be created automatically when the first download starts.
                </p>
                <Button className="mt-6" variant="outline" onClick={() => navigate("/")}>
                  <ArrowRight size={16} className="mr-2" />
                  Go to dashboard
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {channels.map((channel) => (
                  <div key={channel.id} className="rounded-xl border border-border/60 bg-background/60 p-4 shadow-sm">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <User size={20} />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{channel.title}</div>
                            <div className="truncate text-sm text-muted-foreground">{channel.source_url}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Badge variant={channel.active ? "success" : "secondary"}>
                            {channel.active ? "Active" : "Paused"}
                          </Badge>
                          {channel.channel_id ? <Badge variant="outline">Channel ID linked</Badge> : null}
                          <Badge variant="outline">{videosByChannel.get(channel.id)?.length ?? 0} videos</Badge>
                          <Badge variant="outline">
                            {(videosByChannel.get(channel.id) ?? []).filter((video) => video.downloaded).length} downloaded
                          </Badge>
                        </div>

                        <div className="space-y-1 text-sm">
                          <div className="font-mono text-xs break-all text-muted-foreground">{channel.folder_path}</div>
                          <div className="text-muted-foreground">
                            {channel.last_downloaded_at
                              ? `Last download ${formatRelativeTime(channel.last_downloaded_at)}`
                              : "No downloads recorded yet"}
                          </div>
                        </div>
                      </div>

                      <a href={channel.source_url} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm">
                          Open source
                        </Button>
                      </a>
                    </div>

                    <div className="mt-4 space-y-2">
                      {(videosByChannel.get(channel.id) ?? [])
                        .slice()
                        .sort((left, right) => getVideoStatusRank(left) - getVideoStatusRank(right))
                        .map((video) => (
                          <div key={video.id} className="flex items-center justify-between rounded-lg bg-muted/40 p-3">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium">{video.title}</div>
                              <div className="truncate text-xs text-muted-foreground">
                                {video.downloaded
                                  ? video.local_path
                                  : isUndownloadableError(video.download_error)
                                    ? video.download_error
                                    : video.download_error || "Queued for download"}
                              </div>
                            </div>
                            <div
                              className={cn(
                                "ml-4 flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium",
                                video.downloaded && "bg-emerald-500/10 text-emerald-500",
                                video.download_error && !video.downloaded && "bg-destructive/10 text-destructive",
                                !video.downloaded && !video.download_error && "bg-blue-500/10 text-blue-500",
                              )}
                            >
                              {video.downloaded ? (
                                <CheckCircle2 size={12} />
                              ) : video.download_error ? (
                                <AlertCircle size={12} />
                              ) : (
                                <Download size={12} />
                              )}
                              {getVideoStatusLabel(video)}
                            </div>
                          </div>
                        ))}
                      {(videosByChannel.get(channel.id) ?? []).length === 0 && (
                        <div className="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">
                          No videos recorded for this channel yet.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border/60 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle>Library overview</CardTitle>
              <CardDescription>Channel downloads live alongside playlist content using the same media root.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-muted/40 p-3">
                <div className="text-sm font-semibold">
                  {downloadedVideos}/{totalVideos} downloaded
                </div>
                <div className="text-xs text-muted-foreground">Videos added from the Dashboard appear here automatically.</div>
              </div>

              <div className="rounded-lg bg-muted/40 p-3">
                <div className="text-sm font-semibold">{failedVideos} failed</div>
                <div className="text-xs text-muted-foreground">Issues are surfaced with the same status treatment used on playlists.</div>
              </div>

              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                <div className="font-medium text-foreground">Folder layout</div>
                <div className="mt-2 space-y-1 font-mono text-xs break-all">
                  <div>media_root / Channels / &lt;channel folder&gt;</div>
                  <div>media_root / Playlists / &lt;playlist folder&gt;</div>
                </div>
              </div>

              <Button variant="secondary" className="w-full" onClick={() => navigate("/settings")}>
                <RefreshCcw size={16} className="mr-2" />
                Adjust media root
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle>How channels are created</CardTitle>
              <CardDescription>These steps match the playlist flow so the UI feels consistent.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>1. Paste a YouTube URL on the Dashboard.</p>
              <p>2. The app detects the channel and stores videos in the channel folder.</p>
              <p>3. Changing the media root keeps folder paths and downloads aligned.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
