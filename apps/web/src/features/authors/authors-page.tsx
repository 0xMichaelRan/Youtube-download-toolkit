import { Plus, Users, User, ArrowRight, CheckCircle2, AlertCircle, Download } from "lucide-react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { fetchAuthors, fetchAuthorVideos } from "../../api/client";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { cn } from "../../utils/ui";

export function AuthorsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["authors"],
    queryFn: fetchAuthors,
  });
  const authors = data?.items ?? [];
  const activeAuthors = authors.filter((author) => author.active);
  const authorVideoQueries = useQueries({
    queries: authors.map((author) => ({
      queryKey: ["author-videos", author.id],
      queryFn: () => fetchAuthorVideos(author.id),
      refetchInterval: 3000,
    })),
  });
  const videosByAuthor = new Map(
    authors.map((author, index) => [author.id, authorVideoQueries[index]?.data?.items ?? []]),
  );
  const totalVideos = Array.from(videosByAuthor.values()).reduce((total, videos) => total + videos.length, 0);
  const downloadedVideos = Array.from(videosByAuthor.values()).reduce(
    (total, videos) => total + videos.filter((video) => video.downloaded).length,
    0,
  );
  const failedVideos = Array.from(videosByAuthor.values()).reduce(
    (total, videos) => total + videos.filter((video) => video.download_error).length,
    0,
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Authors</h1>
          <p className="text-muted-foreground mt-2">Follow YouTube channels and auto-download new uploads.</p>
        </div>
        <Button>
          <Plus size={16} className="mr-2" />
          Follow
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{isLoading ? "..." : authors.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Tracked Authors</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">{isLoading ? "..." : activeAuthors.length}</div>
            <p className="text-sm text-muted-foreground mt-1">Active Monitoring</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalVideos}</div>
            <p className="text-sm text-muted-foreground mt-1">Author Videos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-destructive">{failedVideos}</div>
            <p className="text-sm text-muted-foreground mt-1">Failed Downloads</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Followed Authors</CardTitle>
            <CardDescription>Channels you are currently monitoring for new content.</CardDescription>
          </CardHeader>
          <CardContent>
            {authors.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-lg bg-muted/30">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground">
                  <Users size={24} />
                </div>
                <h3 className="text-lg font-semibold">No authors followed yet</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                  Paste a video URL on the Dashboard to initialize an author folder and start a download.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {authors.map((author) => (
                  <div key={author.id} className="rounded-lg border p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{author.title}</div>
                        <div className="text-xs text-muted-foreground">{author.folder_path}</div>
                      </div>
                      <a href={author.source_url} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm">Open</Button>
                      </a>
                    </div>
                    <div className="space-y-2">
                      {(videosByAuthor.get(author.id) ?? []).map((video) => (
                        <div key={video.id} className="flex items-center justify-between rounded-md bg-muted/40 p-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium">{video.title}</div>
                            <div className="truncate text-xs text-muted-foreground">
                              {video.downloaded
                                ? video.local_path
                                : video.download_error || "Queued for download"}
                            </div>
                          </div>
                          <div
                            className={cn(
                              "ml-4 flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium",
                              video.downloaded && "bg-emerald-500/10 text-emerald-500",
                              video.download_error && "bg-destructive/10 text-destructive",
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
                            {video.downloaded ? "Downloaded" : video.download_error ? "Failed" : "Downloading"}
                          </div>
                        </div>
                      ))}
                      {(videosByAuthor.get(author.id) ?? []).length === 0 && (
                        <div className="rounded-md bg-muted/30 p-3 text-sm text-muted-foreground">
                          No videos recorded for this author yet.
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
          <h3 className="text-lg font-semibold px-1">Recommended</h3>
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="rounded-lg bg-muted/40 p-3">
                <div className="text-sm font-semibold">{downloadedVideos}/{totalVideos} downloaded</div>
                <div className="text-xs text-muted-foreground">Videos added from Dashboard intake appear here.</div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold">
                    <User size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">YouTube Creators</div>
                    <div className="text-xs text-muted-foreground truncate w-32">Official updates...</div>
                  </div>
                </div>
                <Button variant="secondary" size="sm">Follow</Button>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                    <User size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Vite JS</div>
                    <div className="text-xs text-muted-foreground truncate w-32">Frontend tooling...</div>
                  </div>
                </div>
                <Button variant="secondary" size="sm">Follow</Button>
              </div>

              <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground">
                View More Recommendations
                <ArrowRight size={12} className="ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
