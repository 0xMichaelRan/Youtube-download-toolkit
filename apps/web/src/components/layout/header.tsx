import { Search, Bell, HelpCircle } from "lucide-react";

export function Header() {
  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
      <div className="h-full px-6 flex items-center justify-between">
        <div className="relative w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <input 
            type="text" 
            placeholder="Search videos, playlists..." 
            className="w-full bg-muted/50 border-none rounded-md py-2 pl-10 pr-4 text-sm focus:ring-1 focus:ring-ring outline-none transition-all"
          />
        </div>
        
        <div className="flex items-center gap-4">
          <button className="text-muted-foreground hover:text-foreground transition-colors">
            <HelpCircle size={20} />
          </button>
          <button className="text-muted-foreground hover:text-foreground transition-colors relative">
            <Bell size={20} />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full border-2 border-background"></span>
          </button>
        </div>
      </div>
    </header>
  );
}
