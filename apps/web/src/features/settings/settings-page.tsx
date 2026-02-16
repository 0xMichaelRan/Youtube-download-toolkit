import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, Edit3, FolderCog, FolderOpen, RefreshCcw, Save, TriangleAlert, FolderOpenDot, FolderSearch } from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { pickSettingsFolder } from "../../api/client";
import { useSettings, useSettingsSync, useSyncSettings, useUpdateSettings } from "./use-settings";

export function SettingsPage() {
  const settingsQuery = useSettings();
  const syncStatsQuery = useSettingsSync();
  const updateSettingsMutation = useUpdateSettings();
  const syncSettingsMutation = useSyncSettings();
  const [mediaRoot, setMediaRoot] = useState("");
  const [isEditingMediaRoot, setIsEditingMediaRoot] = useState(false);

  useEffect(() => {
    if (settingsQuery.data && !isEditingMediaRoot) {
      setMediaRoot(settingsQuery.data.media_root);
    }
  }, [isEditingMediaRoot, settingsQuery.data]);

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

  const syncStats = syncStatsQuery.data;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedSettings = await updateSettingsMutation.mutateAsync({
      media_root: mediaRoot.trim(),
    });
    await syncSettingsMutation.mutateAsync();
    setMediaRoot(updatedSettings.media_root);
    setIsEditingMediaRoot(false);
  }

  async function handleSync() {
    await syncSettingsMutation.mutateAsync();
  }

  async function handlePickFolder() {
    const response = await pickSettingsFolder();
    if (response.selected_path) {
      setMediaRoot(response.selected_path);
    }
  }

  function handleEditMediaRoot() {
    setMediaRoot(currentMediaRoot);
    setIsEditingMediaRoot(true);
  }

  function handleCancelMediaRootEdit() {
    setMediaRoot(currentMediaRoot);
    setIsEditingMediaRoot(false);
  }

  const currentMediaRoot = settingsQuery.data?.media_root ?? "";
  const hasChanges = mediaRoot.trim() !== currentMediaRoot.trim();
  const isSavingMediaRoot = updateSettingsMutation.isPending || syncSettingsMutation.isPending;
  const mediaRootUpdatedAt = settingsQuery.data?.updated_at ?? null;
  const lastSyncedAt = syncStats?.last_synced_at ?? null;
  const isSyncing = syncSettingsMutation.isPending;
  const isDirty = isEditingMediaRoot && hasChanges;
  const syncStatCards = [
    {
      label: "Playlists present",
      value: syncStats?.playlists_present ?? 0,
      icon: FolderSearch,
      tone: "normal",
      warning: false,
      description: "Playlists found under the media root.",
    },
    {
      label: "Channels present",
      value: syncStats?.channels_present ?? 0,
      icon: FolderOpenDot,
      tone: "normal",
      warning: false,
      description: "Channel folders found under the media root.",
    },
    {
      label: "Videos present",
      value: syncStats?.videos_present ?? 0,
      icon: CheckCircle2,
      tone: "normal",
      warning: false,
      description: "Video files detected in Playlists and Channels.",
    },
    {
      label: "Missing videos",
      value: syncSettingsMutation.data?.missing_videos ?? 0,
      icon: TriangleAlert,
      tone: "warning",
      warning: true,
      description: "Files that could not be matched in the current media root.",
    },
  ];

  function formatTimestamp(value: string | null) {
    if (!value) {
      return "Not available";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Configure the media root used for playlist and channel downloads, then sync the library after you move files manually.
        </p>
      </div>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-primary" />
            Current state
          </CardTitle>
          <CardDescription>Quick overview of the configured media root and the latest sync state.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Media root</div>
              <div className="mt-2 font-mono text-sm break-all">{currentMediaRoot || "Not configured yet"}</div>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Last updated</div>
              <div className="mt-2 text-sm">{formatTimestamp(mediaRootUpdatedAt)}</div>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Last synced</div>
              <div className="mt-2 text-sm">{formatTimestamp(lastSyncedAt)}</div>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Status</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant={isEditingMediaRoot ? (isDirty ? "warning" : "secondary") : "success"}>
                  {isEditingMediaRoot ? (isDirty ? "Unsaved changes" : "Editing") : "Preview"}
                </Badge>
                <Badge variant={isSyncing ? "warning" : "success"}>{isSyncing ? "Syncing" : "Ready"}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderCog className="h-5 w-5 text-primary" />
            Media root
          </CardTitle>
          <CardDescription>
            Preview the current folder layout by default. Edit to change the root, then save to sync the library and refresh local paths.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="text-sm font-medium text-muted-foreground">
                  {isEditingMediaRoot ? "Media root path" : "Preview"}
                </div>
                {!isEditingMediaRoot ? (
                  previewPaths.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {previewPaths.map((path) => (
                        <Badge key={path} variant="outline" className="font-mono text-[11px]">
                          {path}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-background/60 p-3 text-sm text-muted-foreground">
                      <FolderCog className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>Choose a media root to preview the derived folders.</span>
                    </div>
                  )
                ) : (
                  <div className="font-mono text-sm break-all text-foreground">
                    {mediaRoot.trim() || "No media root selected"}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={handleEditMediaRoot} disabled={settingsQuery.isLoading || isSavingMediaRoot}>
                  <Edit3 className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </div>
            </div>

            {isEditingMediaRoot ? (
              <div className="mt-4 space-y-2">
                <label htmlFor="media-root" className="text-sm font-medium">
                  Media root path
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    id="media-root"
                    type="text"
                    value={mediaRoot}
                    onChange={(event) => setMediaRoot(event.target.value)}
                    placeholder="/Users/you/Videos or ./assets"
                    className="h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring"
                    disabled={settingsQuery.isLoading || isSavingMediaRoot}
                  />
                  <Button type="button" variant="secondary" onClick={handlePickFolder} disabled={settingsQuery.isLoading || isSavingMediaRoot}>
                    <FolderOpen className="mr-2 h-4 w-4" />
                    Choose folder
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  {settingsQuery.isLoading
                    ? "Loading current media root..."
                    : "Changing this value only saves the new root. Move the folders manually, then click Sync to refresh database paths."}
                </p>
              </div>
            ) : null}

            {isEditingMediaRoot ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={handleCancelMediaRootEdit} disabled={settingsQuery.isLoading || isSavingMediaRoot}>
                  Cancel
                </Button>
                <Button type="submit" disabled={settingsQuery.isLoading || isSavingMediaRoot || !mediaRoot.trim() || !hasChanges}>
                  {updateSettingsMutation.isPending || syncSettingsMutation.isPending ? (
                    <>
                      <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                      Saving and syncing...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save
                    </>
                  )}
                </Button>
              </div>
            ) : null}
          </div>

          {updateSettingsMutation.isError ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {(updateSettingsMutation.error as Error).message}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCcw className="h-5 w-5 text-primary" />
            Sync
          </CardTitle>
          <CardDescription>
            Scan the current media root, refresh DB paths, and relink videos to local files. This is the step to run after moving folders manually.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {syncStatCards.map((card) => {
              const Icon = card.icon;
              const value = card.warning
                ? syncSettingsMutation.data?.missing_videos ?? "—"
                : syncStatsQuery.isLoading
                  ? "..."
                  : card.value;

              return (
                <div
                  key={card.label}
                  className={card.warning ? "rounded-lg border border-amber-500/30 bg-amber-500/10 p-4" : "rounded-lg border border-border/60 bg-muted/30 p-4"}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={card.warning ? "text-xs uppercase tracking-wide text-amber-700" : "text-xs uppercase tracking-wide text-muted-foreground"}>
                        {card.label}
                      </div>
                      <div className={card.warning ? "mt-2 text-2xl font-bold text-amber-700" : "mt-2 text-2xl font-bold"}>{value}</div>
                    </div>
                    <Icon className={card.warning ? "h-5 w-5 text-amber-700" : "h-5 w-5 text-primary"} />
                  </div>
                  <p className={card.warning ? "mt-3 text-sm text-amber-700/80" : "mt-3 text-sm text-muted-foreground"}>{card.description}</p>
                </div>
              );
            })}
          </div>

          <div className="space-y-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">
                {syncSettingsMutation.data ? (
                  <span>
                    Matched <span className="font-medium text-foreground">{syncSettingsMutation.data.matched_videos}</span> videos and relinked <span className="font-medium text-foreground">{syncSettingsMutation.data.relinked_videos}</span> files.
                  </span>
                ) : (
                  <span>
                    Sync updates playlist and channel DB paths, then marks which videos are linked or missing in the current media root.
                  </span>
                )}
              </div>
              <Button onClick={handleSync} disabled={syncSettingsMutation.isPending || syncStatsQuery.isLoading || isSavingMediaRoot} variant="secondary">
                {syncSettingsMutation.isPending ? (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4" />
                    Sync
                  </>
                )}
              </Button>
            </div>

            {syncSettingsMutation.isPending ? (
              <div className="h-1 w-full overflow-hidden rounded-full bg-border">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
              </div>
            ) : null}

            {syncSettingsMutation.data ? (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <RefreshCcw className="h-4 w-4 text-primary" />
                  Sync complete
                </div>
                <div className="mt-2 grid gap-1 text-muted-foreground sm:grid-cols-2">
                  <p>Matched videos: {syncSettingsMutation.data.matched_videos}</p>
                  <p>Relinked videos: {syncSettingsMutation.data.relinked_videos}</p>
                  <p>Unchanged videos: {syncSettingsMutation.data.unchanged_videos}</p>
                  <p>Missing videos: {syncSettingsMutation.data.missing_videos}</p>
                </div>
              </div>
            ) : null}

            <div className="text-sm text-muted-foreground">
              Last synced: <span className="font-medium text-foreground">{formatTimestamp(lastSyncedAt)}</span>
            </div>
          </div>

          {syncSettingsMutation.isError ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {(syncSettingsMutation.error as Error).message}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
