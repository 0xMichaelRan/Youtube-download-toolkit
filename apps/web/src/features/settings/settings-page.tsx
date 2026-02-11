import { FormEvent, useEffect, useMemo, useState } from "react";
import { FolderCog, RefreshCcw, Save } from "lucide-react";

import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { useSettings, useUpdateSettings } from "./use-settings";

export function SettingsPage() {
  const settingsQuery = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  const [mediaRoot, setMediaRoot] = useState("");

  useEffect(() => {
    if (settingsQuery.data) {
      setMediaRoot(settingsQuery.data.media_root);
    }
  }, [settingsQuery.data]);

  const previewPaths = useMemo(() => {
    const trimmed = mediaRoot.trim();
    if (!trimmed) {
      return [];
    }

    return [
      `${trimmed}/Playlists`,
      `${trimmed}/Channels`,
    ];
  }, [mediaRoot]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await updateSettingsMutation.mutateAsync({
      media_root: mediaRoot.trim(),
    });
  }

  const rescanSummary = updateSettingsMutation.data?.library_rescan;
  const currentMediaRoot = settingsQuery.data?.media_root ?? "";
  const hasChanges = mediaRoot.trim() !== currentMediaRoot.trim();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Configure the media root used for playlist and channel downloads.
        </p>
      </div>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderCog className="h-5 w-5 text-primary" />
            Media root
          </CardTitle>
          <CardDescription>
            All playlist downloads are stored under <code>Playlists</code> and all single-video
            downloads are stored under <code>Channels</code> inside this root.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label htmlFor="media-root" className="text-sm font-medium">
                Media root path
              </label>
              <input
                id="media-root"
                type="text"
                value={mediaRoot}
                onChange={(event) => setMediaRoot(event.target.value)}
                placeholder="/Users/you/Videos or ./assets"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring"
                disabled={settingsQuery.isLoading}
              />
              <p className="text-sm text-muted-foreground">
                {settingsQuery.isLoading
                  ? "Loading current media root..."
                  : "Changing this value will move tracked folders, then rescan the library to refresh saved local paths."}
              </p>
            </div>

            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              <div className="font-medium text-foreground">Preview</div>
              {previewPaths.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {previewPaths.map((path) => (
                    <li key={path} className="font-mono text-xs break-all">
                      {path}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2">Enter a media root to preview the resulting storage paths.</p>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">
                {currentMediaRoot ? (
                  <span>
                    Current root: <span className="font-medium text-foreground">{currentMediaRoot}</span>
                  </span>
                ) : (
                  <span>Current root is not yet loaded.</span>
                )}
              </div>
              <Button type="submit" disabled={settingsQuery.isLoading || updateSettingsMutation.isPending || !mediaRoot.trim() || !hasChanges}>
                {updateSettingsMutation.isPending ? (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save changes
                  </>
                )}
              </Button>
            </div>
          </form>

          {updateSettingsMutation.isError ? (
            <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {(updateSettingsMutation.error as Error).message}
            </div>
          ) : null}

          {rescanSummary ? (
            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <RefreshCcw className="h-4 w-4 text-primary" />
                Library rescanned
              </div>
              <div className="mt-2 grid gap-1 text-muted-foreground sm:grid-cols-2">
                <p>Playlists scanned: {rescanSummary.playlists_scanned}</p>
                <p>Files scanned: {rescanSummary.files_scanned}</p>
                <p>Relinked videos: {rescanSummary.relinked_videos}</p>
                <p>Missing videos: {rescanSummary.missing_videos}</p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
