import { Plus, Users, User, ArrowRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { cn } from "../../utils/ui";

export function AuthorsPage() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Authors</h1>
          <p className="text-muted-foreground mt-2">Follow YouTube channels and auto-download new uploads.</p>
        </div>
        <Button>
          <Plus size={16} className="mr-2" />
          Follow Author
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">0</div>
            <p className="text-sm text-muted-foreground mt-1">Tracked Authors</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">0</div>
            <p className="text-sm text-muted-foreground mt-1">Active Monitoring</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">Online</div>
            <p className="text-sm text-muted-foreground mt-1">Status</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-destructive">0</div>
            <p className="text-sm text-muted-foreground mt-1">Alerts</p>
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
            <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-lg bg-muted/30">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground">
                <Users size={24} />
              </div>
              <h3 className="text-lg font-semibold">No authors followed yet</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                Follow your favorite creators to stay updated with their latest content automatically.
              </p>
              <Button variant="outline" className="mt-6">
                Explore Recommendations
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <h3 className="text-lg font-semibold px-1">Recommended</h3>
          <Card>
            <CardContent className="p-4 space-y-4">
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
