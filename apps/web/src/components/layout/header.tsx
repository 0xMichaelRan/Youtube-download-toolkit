import { Search, Bell, HelpCircle, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "../ui/button";

export function Header({ 
  onToggleSidebar, 
  isSidebarCollapsed 
}: { 
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
}) {
  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onToggleSidebar} className="text-muted-foreground">
            {isSidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </Button>
          
          <div className="relative w-96 hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <input 
              type="text" 
              placeholder="Search..." 
              className="w-full bg-muted/50 border-none rounded-md py-2 pl-10 pr-4 text-sm focus:ring-1 focus:ring-ring outline-none transition-all"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="text-muted-foreground">
            <HelpCircle size={20} />
          </Button>
          <Button variant="ghost" size="icon" className="text-muted-foreground relative">
            <Bell size={20} />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full border-2 border-background"></span>
          </Button>
        </div>
      </div>
    </header>
  );
}
