import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock, Download, Loader2, XCircle } from "lucide-react";
import { activityStreamUrl, fetchActivity, type Activity as ActivityState } from "../../api/client";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";

function statusIcon(status: string) {
  if (status === "running") return <Loader2 size={18} className="animate-spin text-blue-500" />;
  if (status === "succeeded") return <CheckCircle2 size={18} className="text-emerald-500" />;
  if (status === "failed") return <XCircle size={18} className="text-destructive" />;
  return <Clock size={18} className="text-muted-foreground" />;
}

function formatTime(value: string | null) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString();
}

export function QueuePage() {
  const [activity, setActivity] = useState<ActivityState | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchActivity()
      .then((snapshot) => {
        if (mounted) setActivity(snapshot);
      })
      .catch((error: Error) => {
        if (mounted) setStreamError(error.message);
      });

    const source = new EventSource(activityStreamUrl());
    source.addEventListener("activity", (event) => {
      setActivity(JSON.parse(event.data) as ActivityState);
      setStreamError(null);
    });
    source.onerror = () => {
      setStreamError("Live activity stream disconnected. Reconnecting...");
    };

    return () => {
      mounted = false;
      source.close();
    };
  }, []);

  const progress = activity?.items_total ? Math.round((activity.items_completed / activity.items_total) * 100) : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Queue</h1>
        <p className="mt-2 text-muted-foreground">Monitor active download tasks and live progress updates.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Download size={20} />
                Current job
              </CardTitle>
              <CardDescription>Updated live from the activity stream.</CardDescription>
            </div>
            <Badge variant="outline">{activity?.status ?? "loading"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {streamError && (
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-500">
              {streamError}
            </div>
          )}

          <div className="rounded-xl border bg-background p-4">
            <div className="flex items-start gap-3">
              {statusIcon(activity?.status ?? "idle")}
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{activity?.message ?? "No active job"}</div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {activity?.video_title ?? activity?.playlist_title ?? activity?.operation ?? "Waiting for work"}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">
                {activity?.items_completed ?? 0} / {activity?.items_total ?? 0}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border bg-background p-4">
              <div className="text-xs font-semibold uppercase text-muted-foreground">Operation</div>
              <div className="mt-1 font-medium">{activity?.operation ?? "None"}</div>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <div className="text-xs font-semibold uppercase text-muted-foreground">Browser Cookies</div>
              <div className="mt-1 font-medium">{activity?.cookies_browser ?? "Default"}</div>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <div className="text-xs font-semibold uppercase text-muted-foreground">Started</div>
              <div className="mt-1 font-medium">{formatTime(activity?.started_at ?? null)}</div>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <div className="text-xs font-semibold uppercase text-muted-foreground">Updated</div>
              <div className="mt-1 font-medium">{formatTime(activity?.updated_at ?? null)}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity size={20} />
            Live updates
          </CardTitle>
          <CardDescription>The backend publishes status changes over the existing activity stream.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
