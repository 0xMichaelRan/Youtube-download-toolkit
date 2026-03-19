import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { SyncLanguage } from "../types";
import { useSyncPlaylist } from "../use-playlists";

type SyncPlaylistModalProps = {
  isOpen: boolean;
  onClose: () => void;
  playlistId: string | null;
  playlistTitle: string;
  syncLanguage: SyncLanguage;
  setSyncLanguage: (lang: SyncLanguage) => void;
};

export function SyncPlaylistModal({
  isOpen,
  onClose,
  playlistId,
  playlistTitle,
  syncLanguage,
  setSyncLanguage,
}: SyncPlaylistModalProps) {
  const syncPlaylist = useSyncPlaylist();

  async function handleConfirmSync() {
    if (!playlistId) return;
    await syncPlaylist.mutateAsync({
      playlistId,
      language: syncLanguage,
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
        className="w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader>
          <CardTitle>Sync Playlist</CardTitle>
          <CardDescription>Choose language for video titles from "{playlistTitle}".</CardDescription>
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
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={syncPlaylist.isPending} onClick={handleConfirmSync}>
            {syncPlaylist.isPending ? "Syncing..." : "Sync"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
