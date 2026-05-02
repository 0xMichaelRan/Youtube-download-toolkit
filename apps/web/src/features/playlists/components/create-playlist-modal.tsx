import { Dispatch, FormEvent, SetStateAction } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { FormState, initialFormState } from "../types";
import { useCreatePlaylist, useSyncPlaylist } from "../use-playlists";

type CreatePlaylistModalProps = {
  isOpen: boolean;
  onClose: () => void;
  form: FormState;
  setForm: Dispatch<SetStateAction<FormState>>;
  onSuccess: (playlistId: string) => void;
};

export function CreatePlaylistModal({
  isOpen,
  onClose,
  form,
  setForm,
  onSuccess,
}: CreatePlaylistModalProps) {
  const createPlaylist = useCreatePlaylist();
  const syncPlaylist = useSyncPlaylist();

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateTitleAndFolder(title: string) {
    setForm((current) => ({ ...current, title, folder_name: title }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = await createPlaylist.mutateAsync({
      source_url: form.source_url.trim(),
      title: form.title.trim(),
      folder_name: form.title.trim(),
      folder_path: form.folder_path.trim() || undefined,
      sync_language: form.sync_language,
      resolution_limit: form.resolution_limit ? Number(form.resolution_limit) : null,
      active: true,
      playlist_id: null,
    });
    await syncPlaylist.mutateAsync({ playlistId: created.id, language: created.sync_language });
    setForm(initialFormState);
    onClose();
    onSuccess(created.id);
  }

  if (!isOpen) return null;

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
                  onChange={(event) => updateTitleAndFolder(event.target.value)}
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
            <Button variant="ghost" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={createPlaylist.isPending || syncPlaylist.isPending}>
              {createPlaylist.isPending || syncPlaylist.isPending ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
