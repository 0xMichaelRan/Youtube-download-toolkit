import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { batchSizeOptions } from "../types";
import { useCookieBrowsers, useDownloadNewVideos } from "../use-playlists";

type PlaylistVideo = {
  id: string;
  title: string;
  downloaded: boolean;
  download_error: string | null;
};

type DownloadModalProps = {
  isOpen: boolean;
  onClose: () => void;
  playlistId: string | null;
  playlistTitle: string;
  nextBatchVideos: PlaylistVideo[];
  downloadBatchSize: string;
  setDownloadBatchSize: (size: string) => void;
  downloadBrowser: string;
  setDownloadBrowser: (browser: string) => void;
};

export function DownloadModal({
  isOpen,
  onClose,
  playlistId,
  playlistTitle,
  nextBatchVideos,
  downloadBatchSize,
  setDownloadBatchSize,
  downloadBrowser,
  setDownloadBrowser,
}: DownloadModalProps) {
  const downloadNewVideos = useDownloadNewVideos();
  const cookieBrowsers = useCookieBrowsers();
  const browserOptions = cookieBrowsers.data?.options ?? [];

  async function handleConfirmDownload() {
    if (!playlistId) return;
    await downloadNewVideos.mutateAsync({
      playlistId,
      batchSize: Number(downloadBatchSize),
      cookiesBrowser: downloadBrowser,
    });
    onClose();
  }

  if (!isOpen || !playlistId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader>
          <CardTitle>Confirm Download</CardTitle>
          <CardDescription>
            Previewing the next {nextBatchVideos.length} videos from "{playlistTitle}".
          </CardDescription>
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
                <div
                  className="p-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
                  key={video.id}
                >
                  <div className="truncate pr-4 text-sm font-medium">{video.title}</div>
                  <Badge variant="outline">Queued</Badge>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No downloadable videos found.
              </div>
            )}
          </div>
        </CardContent>
        <div className="p-6 pt-0 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={downloadNewVideos.isPending || nextBatchVideos.length === 0}
            onClick={handleConfirmDownload}
          >
            {downloadNewVideos.isPending
              ? "Downloading..."
              : `Download ${nextBatchVideos.length}`}
          </Button>
        </div>
      </Card>
    </div>
  );
}
