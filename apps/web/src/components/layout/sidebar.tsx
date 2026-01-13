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
    label: "Queue",
    icon: Download,
  },
  {
    to: "/settings",
    label: "Settings",
    icon: Settings,
  },
];

export function Sidebar({ isCollapsed }: { isCollapsed: boolean }) {
  return (
    <aside className={cn(
      "border-r border-border bg-card flex flex-col h-screen sticky top-0 transition-all duration-300 z-20",
      isCollapsed ? "w-20" : "w-64"
    )}>
      <div className={cn(
        "p-6 flex items-center gap-3 overflow-hidden whitespace-nowrap",
        isCollapsed && "justify-center px-2"
      )}>
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
          <Play size={20} fill="currentColor" />
        </div>
        {!isCollapsed && <span className="font-bold text-xl tracking-tight">yt-down</span>}
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors overflow-hidden whitespace-nowrap",
                isCollapsed && "justify-center px-0",
                isActive 
                  ? "bg-accent text-accent-foreground" 
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )
            }
            title={isCollapsed ? item.label : undefined}
          >
            <item.icon size={18} className="shrink-0" />
            {!isCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      
      <div className={cn(
        "p-4 border-t border-border overflow-hidden whitespace-nowrap",
        isCollapsed && "px-2"
      )}>
        <div className={cn(
          "flex items-center gap-3 px-3 py-2",
          isCollapsed && "justify-center px-0"
        )}>
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold shrink-0">
            YS
          </div>
          {!isCollapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate">User</span>
              <span className="text-xs text-muted-foreground truncate">Admin</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
