import { Bell, User, Search, Command } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useLocation, useNavigate } from "react-router-dom";
import { useUser } from "@/contexts/UserContext";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SearchResult {
  id: string;
  title: string;
  description: string;
  type: 'page' | 'feature' | 'action';
  url?: string;
  icon?: string;
}

const searchData: SearchResult[] = [
  // Pages
  { id: 'dashboard', title: 'Dashboard', description: 'Main dashboard overview', type: 'page', url: '/' },
  { id: 'submit-performance', title: 'Submit Performance', description: 'Log your workout performance', type: 'page', url: '/submit-performance' },
  { id: 'my-plan', title: 'My Plan', description: 'View your personalized workout plan', type: 'page', url: '/my-plan' },
  { id: 'history', title: 'Workout History', description: 'View your past workouts', type: 'page', url: '/history' },
  { id: 'analytics', title: 'Performance Analytics', description: 'Analyze your performance metrics', type: 'page', url: '/analytics' },
  { id: 'settings', title: 'Settings', description: 'Manage your account settings', type: 'page', url: '/settings' },
  
  // Features
  { id: 'ai-recommendations', title: 'AI Recommendations', description: 'Get personalized workout suggestions', type: 'feature' },
  { id: 'fatigue-tracking', title: 'Fatigue Tracking', description: 'Monitor your recovery and fatigue levels', type: 'feature' },
  { id: 'jump-metrics', title: 'Jump Metrics', description: 'Track your vertical jump performance', type: 'feature' },
  { id: 'ground-contact-time', title: 'Ground Contact Time', description: 'Monitor your plyometric efficiency', type: 'feature' },
  
  // Actions
  { id: 'start-workout', title: 'Start Workout', description: 'Begin a new plyometric session', type: 'action' },
  { id: 'log-performance', title: 'Log Performance', description: 'Record your workout results', type: 'action' },
  { id: 'view-plan', title: 'View Plan', description: 'Check your current training plan', type: 'action' },
];

export function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useUser();
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter search results based on query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSearchResults([]);
      return;
    }

    const filtered = searchData.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setSearchResults(filtered);
  }, [searchQuery]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSelect = (result: SearchResult) => {
    if (result.url) {
      navigate(result.url);
    }
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const handleSearchClick = () => {
    setIsSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 100);
  };

  return (
    <>
    <header className="h-16 border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="flex h-full items-center justify-between px-6">
          <div className="flex items-center gap-4 flex-1">
          <SidebarTrigger className="lg:hidden" />
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClick={handleSearchClick}
                  className="pl-10 pr-20 rounded-full border-gray-200 bg-white cursor-pointer"
                  readOnly
                />
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                  <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md shadow-sm">
                    <Command className="h-3 w-3 text-gray-500" />
                    <span className="text-xs text-gray-500 font-medium">K</span>
                  </div>
                </div>
              </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-2 w-2 bg-destructive rounded-full" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="p-3 border-b">
                <h3 className="font-semibold">Notifications</h3>
              </div>
              <DropdownMenuItem className="p-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Your AI plan is ready!</p>
                  <p className="text-xs text-muted-foreground">
                    New moderate intensity workout available
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem className="p-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Recovery reminder</p>
                  <p className="text-xs text-muted-foreground">
                    Don't forget to log your fatigue levels
                  </p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                <Avatar className="h-9 w-9">
                  {user?.photo_url ? (
                    <img 
                      src={user.photo_url}
                      alt={user?.full_name ?? 'User'} 
                      className="h-full w-full object-cover rounded-full"
                    />
                  ) : (
                    <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                      {(user?.full_name || 'A U')
                        .split(' ')
                        .map(s => s[0])
                        .slice(0,2)
                        .join('')
                        .toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <div className="p-3 border-b">
                <p className="text-sm font-medium">{user?.full_name ?? 'Profile'}</p>
                <p className="text-xs text-muted-foreground">{user?.email ?? ''}</p>
              </div>
              <DropdownMenuItem onClick={() => navigate("/settings")}>
                <User className="mr-2 h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/settings")}>
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-destructive"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>

      {/* Search Dialog */}
      <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Search</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search pages, features, and actions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>
            
            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    onClick={() => handleSearchSelect(result)}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-medium">{result.title}</div>
                      <div className="text-sm text-muted-foreground">{result.description}</div>
                    </div>
                    <div className="text-xs text-muted-foreground capitalize">{result.type}</div>
                  </div>
                ))}
              </div>
            )}
            
            {searchQuery && searchResults.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                No results found for "{searchQuery}"
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
