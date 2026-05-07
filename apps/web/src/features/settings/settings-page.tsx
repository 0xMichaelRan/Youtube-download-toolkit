import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleHelp, Edit3, FolderCog, FolderOpen, RefreshCcw, Save, TriangleAlert, FolderOpenDot, FolderSearch } from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { openSettingsFolder, pickSettingsFolder } from "../../api/client";
import { Tooltip } from "../../components/ui/tooltip";
import { useCookieBrowsers } from "../playlists/use-playlists";
import { useSettings, useSettingsSync, useSyncSettings, useUpdateSettings } from "./use-settings";

export function SettingsPage() {
  const settingsQuery = useSettings();
  const cookieBrowsersQuery = useCookieBrowsers();
  const syncStatsQuery = useSettingsSync();
  const updateSettingsMutation = useUpdateSettings();
  const syncSettingsMutation = useSyncSettings();
  const [mediaRoot, setMediaRoot] = useState("");
  const [defaultCookiesBrowser, setDefaultCookiesBrowser] = useState("");
  const [isEditingMediaRoot, setIsEditingMediaRoot] = useState(false);

  useEffect(() => {
    if (settingsQuery.data && !isEditingMediaRoot) {
      setMediaRoot(settingsQuery.data.media_root);
    }
  }, [isEditingMediaRoot, settingsQuery.data]);

  useEffect(() => {
    if (settingsQuery.data) {
      setDefaultCookiesBrowser(settingsQuery.data.default_cookies_browser ?? "round-robin");
    }
  }, [settingsQuery.data]);

  const previewFolders = useMemo(() => {
    const trimmed = mediaRoot.trim();
    if (!trimmed) {
      return [];
    }

    return [
      { key: "playlists", label: "Playlists", path: `${trimmed}/Playlists` },
      { key: "channels", label: "Channels", path: `${trimmed}/Channels` },
    ];
  }, [mediaRoot]);

  const syncStats = syncStatsQuery.data;
  const [lastSyncedAtLocal, setLastSyncedAtLocal] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedSettings = await updateSettingsMutation.mutateAsync({
      media_root: mediaRoot.trim(),
    });
    const result = await syncSettingsMutation.mutateAsync();
    setLastSyncedAtLocal(result.last_synced_at ?? new Date().toISOString());
    setMediaRoot(updatedSettings.media_root);
    setIsEditingMediaRoot(false);
  }

  async function handleSaveDefaultCookiesBrowser() {
    const updatedSettings = await updateSettingsMutation.mutateAsync({
      media_root: currentMediaRoot,
      default_cookies_browser: defaultCookiesBrowser,
    });
    setDefaultCookiesBrowser(updatedSettings.default_cookies_browser ?? "round-robin");
  }

  async function handleSync() {
    const result = await syncSettingsMutation.mutateAsync();
    setLastSyncedAtLocal(result.last_synced_at ?? new Date().toISOString());
  }

  async function handlePickFolder() {
    const response = await pickSettingsFolder();
    if (response.selected_path) {
      setMediaRoot(response.selected_path);
    }
  }

  async function handleOpenFolder(folderName: "playlists" | "channels") {
    await openSettingsFolder(folderName);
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
  const currentDefaultCookiesBrowser = settingsQuery.data?.default_cookies_browser ?? "round-robin";
  const browserOptions = cookieBrowsersQuery.data?.options ?? [];
  const hasDefaultBrowserChanges = defaultCookiesBrowser !== currentDefaultCookiesBrowser;
  const isSavingMediaRoot = updateSettingsMutation.isPending || syncSettingsMutation.isPending;
  const syncStatsDisplay = syncSettingsMutation.data ?? syncStats;
  const lastSyncedAt = lastSyncedAtLocal ?? syncStats?.last_synced_at ?? null;
  const syncStatCards = [
    {
      label: "Playlists",
      value: syncStatsDisplay?.playlists_present ?? 0,
      icon: FolderSearch,
      tone: "neutral" as const,
    },
    {
      label: "Channels",
      value: syncStatsDisplay?.channels_present ?? 0,
      icon: FolderOpenDot,
      tone: "neutral" as const,
    },
    {
      label: "Playlist videos present",
      value: syncStatsDisplay?.playlist_videos_present ?? 0,
      icon: CheckCircle2,
      tone: "healthy" as const,
    },
    {
      label: "Missing videos",
      value: 0,
      icon: TriangleAlert,
      tone: "warning" as const,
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
      timeStyle: "medium",
    }).format(date);
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <Tooltip content="Configure the media root used for playlist and channel downloads, then sync the library after you move files manually.">
          <CircleHelp className="h-4 w-4 text-muted-foreground cursor-help" />
        </Tooltip>
      </div>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderCog className="h-5 w-5 text-primary" />
            Media root
            <Tooltip content="Edit the root, then save to sync the library and refresh local paths.">
              <CircleHelp className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                {!isEditingMediaRoot ? (
                  previewFolders.length > 0 ? (
                    <div className="space-y-3">
                      {previewFolders.map((folder) => (
                        <div key={folder.key} className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="space-y-1">
                            <Badge variant="outline" className="w-fit text-[11px]">
                              {folder.label}
                            </Badge>
                            <div className="font-mono text-sm break-all text-foreground">{folder.path}</div>
                          </div>
                          <Button type="button" variant="secondary" onClick={() => handleOpenFolder(folder.key as "playlists" | "channels")} disabled={isSavingMediaRoot}>
                            <FolderOpen className="mr-2 h-4 w-4" />
                          </Button>
                        </div>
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
                      Saving and scanning...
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
            <Edit3 className="h-5 w-5 text-primary" />
            Default browser cookies
            <Tooltip content="Used app-wide for staging YouTube URLs, fetching metadata, and downloads when no browser is explicitly selected." >
              <CircleHelp className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border/60 bg-muted/20 p-4 space-y-3">
            <div className="space-y-2">
              <label htmlFor="default-cookies-browser" className="text-sm font-medium">
                Default browser cookies
              </label>
              <select
                id="default-cookies-browser"
                value={defaultCookiesBrowser}
                onChange={(event) => setDefaultCookiesBrowser(event.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring"
                disabled={settingsQuery.isLoading || updateSettingsMutation.isPending || syncSettingsMutation.isPending}
              >
                {browserOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-sm text-muted-foreground">
              This value becomes the fallback browser source whenever a request does not specify one.
            </p>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleSaveDefaultCookiesBrowser}
              disabled={
                settingsQuery.isLoading ||
                updateSettingsMutation.isPending ||
                syncSettingsMutation.isPending ||
                !hasDefaultBrowserChanges
              }
            >
              {updateSettingsMutation.isPending ? (
                <>
                  <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save browser
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/80 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCcw className="h-5 w-5 text-primary" />
            Scan library
            <Tooltip content="Aligns folder paths in the database to the current media root, then relinks every playlist and channel video to its local file. Run this after moving files or folders manually.">
              <CircleHelp className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {syncStatCards.map((card) => {
              const Icon = card.icon;
              const isWarning = card.tone === "warning";
              const isHealthy = card.tone === "healthy";
              const displayValue = isWarning
                ? syncSettingsMutation.data?.missing_videos ?? "—"
                : syncStatsQuery.isLoading
                  ? "..."
                  : card.value;

              const cardCls = isWarning
                ? "rounded-lg border border-amber-500/30 bg-amber-500/10 p-4"
                : isHealthy
                  ? "rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4"
                  : "rounded-lg border border-border/60 bg-muted/30 p-4";
              const labelCls = isWarning
                ? "text-xs uppercase tracking-wide text-amber-700"
                : isHealthy
                  ? "text-xs uppercase tracking-wide text-emerald-700"
                  : "text-xs uppercase tracking-wide text-muted-foreground";
              const valueCls = isWarning
                ? "mt-2 text-2xl font-bold text-amber-700"
                : isHealthy
                  ? "mt-2 text-2xl font-bold text-emerald-700"
                  : "mt-2 text-2xl font-bold";
              const iconCls = isWarning
                ? "h-5 w-5 text-amber-700"
                : isHealthy
                  ? "h-5 w-5 text-emerald-700"
                  : "h-5 w-5 text-primary";

              return (
                <div key={card.label} className={cardCls}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={labelCls}>{card.label}</div>
                      <div className={valueCls}>{displayValue}</div>
                    </div>
                    <Icon className={iconCls} />
                  </div>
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
                    Scan library updates folder paths in the database, then matches every video record to a local file in the current media root.
                  </span>
                )}
              </div>
              <Button onClick={handleSync} disabled={syncSettingsMutation.isPending || syncStatsQuery.isLoading || isSavingMediaRoot} variant="secondary">
                {syncSettingsMutation.isPending ? (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4" />
                    Scan library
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
                  Scan complete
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
