import { FormEvent, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "./components/layout/sidebar";
import { Header } from "./components/layout/header";
import { intakeYouTubeUrl } from "./api/client";
import { useAppHealth } from "./features/health/use-app-health";
import { useCookieBrowsers } from "./features/playlists/use-playlists";
import { PlaylistsPage } from "./features/playlists/playlists-page";
import { AuthorsPage } from "./features/authors/authors-page";
import { 
  Activity, 
  Server, 
  AlertCircle, 
  CheckCircle2,
  ExternalLink,
  ArrowRight
} from "lucide-react";
import { Button } from "./components/ui/button";

function HomePage() {
  const { data, isLoading } = useAppHealth();
  const cookieBrowsers = useCookieBrowsers();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [cookiesBrowser, setCookiesBrowser] = useState("round-robin");
  const intakeMutation = useMutation({
    mutationFn: intakeYouTubeUrl,
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["videos"] }),
        queryClient.invalidateQueries({ queryKey: ["authors"] }),
      ]);
      setYoutubeUrl("");
      if (result.kind === "playlist" && result.playlist) {
        navigate(`/playlists/${result.playlist.id}`);
        return;
      }
      navigate("/authors");
    },
  });

  async function handleYouTubeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await intakeMutation.mutateAsync({
      url: youtubeUrl.trim(),
      resolution_limit: 720,
      cookies_browser: cookiesBrowser,
    });
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Welcome back. Here's what's happening with your system.</p>
      </div>

      <form
        onSubmit={handleYouTubeSubmit}
        className="p-4 rounded-2xl border border-border bg-card flex flex-col gap-3 md:flex-row md:items-center"
      >
        <input
          type="url"
          value={youtubeUrl}
          onChange={(event) => setYoutubeUrl(event.target.value)}
          placeholder="Paste a YouTube playlist or video URL"
          className="flex-1 h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          required
        />
        <select
          value={cookiesBrowser}
          onChange={(event) => setCookiesBrowser(event.target.value)}
          className="h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          aria-label="Browser cookies"
        >
          {(cookieBrowsers.data?.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Button type="submit" disabled={intakeMutation.isPending || !youtubeUrl.trim()}>
          {intakeMutation.isPending ? "Working..." : "Next"}
          <ArrowRight size={16} className="ml-2" />
        </Button>
      </form>
      {intakeMutation.error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {intakeMutation.error.message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-primary/10 text-primary">
              <Server size={20} />
            </span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
              <CheckCircle2 size={12} />
              {isLoading ? "Checking..." : "Healthy"}
            </span>
          </div>
          <div className="text-2xl font-bold">{isLoading ? "..." : "Online"}</div>
          <p className="text-sm text-muted-foreground mt-1">System Status</p>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <Activity size={20} />
            </span>
          </div>
          <div className="text-2xl font-bold">{data?.environment ?? "..."}</div>
          <p className="text-sm text-muted-foreground mt-1">Environment</p>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
              <Activity size={20} />
            </span>
          </div>
          <div className="text-2xl font-bold">0</div>
          <p className="text-sm text-muted-foreground mt-1">Active Jobs</p>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <span className="p-2 rounded-lg bg-destructive/10 text-destructive">
              <AlertCircle size={20} />
            </span>
          </div>
          <div className="text-2xl font-bold">0</div>
          <p className="text-sm text-muted-foreground mt-1">System Alerts</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-8 rounded-2xl border border-border bg-card relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 text-primary/5 group-hover:text-primary/10 transition-colors">
            <Activity size={120} />
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold">Manage Playlists</h2>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Sync your favorite YouTube collections and manage local downloads effortlessly.
            </p>
            <div className="mt-8 flex items-center gap-4">
              <Button className="flex items-center gap-2">
                Get Started <ArrowRight size={16} />
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                Docs <ExternalLink size={16} />
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold px-1">Recent Activity</h3>
          <div className="rounded-xl border border-border overflow-hidden">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 bg-card border-b border-border last:border-0 flex items-center justify-between hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <CheckCircle2 size={18} className="text-emerald-500" />
                  </div>
                  <div>
                    <div className="font-medium text-sm">Library Rescan</div>
                    <div className="text-xs text-muted-foreground">Successfully updated metadata.</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground font-medium">
                  {i}h ago
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col items-center justify-center text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-6">
        <Activity size={32} className="text-muted-foreground" />
      </div>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="text-muted-foreground mt-2 max-w-md">{description}</p>
      <div className="mt-8 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 text-sm font-medium">
        Module in development.
      </div>
    </div>
  );
}

export function App() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/20">
      <Sidebar isCollapsed={isSidebarCollapsed} onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        <Header />
        <main className="flex-1 p-8 lg:p-10 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/playlists" element={<PlaylistsPage />} />
              <Route path="/playlists/:playlistId" element={<PlaylistsPage />} />
              <Route path="/authors" element={<AuthorsPage />} />
              <Route 
                path="/queue" 
                element={<PlaceholderPage title="Download Queue" description="Monitor and manage active download tasks." />} 
              />
              <Route
                path="/settings"
                element={
                  <PlaceholderPage
                    title="Settings"
                    description="Configure storage paths and system preferences."
                  />
                }
              />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}
