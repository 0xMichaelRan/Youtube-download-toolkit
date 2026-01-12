import { NavLink } from "react-router-dom";
import { 
  LayoutDashboard, 
  ListMusic, 
  Users, 
  Download, 
  Settings,
  Play
} from "lucide-react";
import { cn } from "../../utils/ui";

const navItems = [
  {
    to: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    to: "/playlists",
    label: "Playlists",
    icon: ListMusic,
  },
  {
    to: "/authors",
    label: "Authors",
    icon: Users,
  },
  {
    to: "/queue",
    label: "Download Queue",
    icon: Download,
  },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-border bg-card flex flex-col h-screen sticky top-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
          <Play size={20} fill="currentColor" />
        </div>
        <span className="font-bold text-xl tracking-tight">yt-down</span>
      </div>
      
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-accent text-accent-foreground" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
            YS
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">User</span>
            <span className="text-xs text-muted-foreground">Admin</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
