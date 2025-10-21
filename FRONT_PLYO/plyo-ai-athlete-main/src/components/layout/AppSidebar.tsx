import { 
  LayoutDashboard, 
  Send, 
  FileText, 
  History, 
  BarChart3, 
  Settings, 
  LogOut
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const navigationItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Submit Performance", url: "/submit-performance", icon: Send },
  { title: "My Plan", url: "/my-plan", icon: FileText },
  { title: "Workout History", url: "/history", icon: History },
  { title: "Performance Analytics", url: "/analytics", icon: BarChart3 },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCollapsed = state === "collapsed";

  const getNavClassName = (isActive: boolean) => 
    `transition-athletic group ${
      isActive 
        ? "bg-gradient-primary text-primary-foreground shadow-glow" 
        : "hover:bg-muted/60 hover:shadow-card"
    }`;

  return (
    <Sidebar
      className={`border-r bg-gradient-subtle transition-athletic ${
        isCollapsed ? "w-14" : "w-64"
      }`}
      collapsible="icon"
    >
      <SidebarContent className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-24 h-16 cursor-pointer" onClick={() => navigate('/')}>
            <img
              src="/logo.svg"
              alt="PlyoAI Logo"
              className="w-full h-full object-contain"
            />
          </div>
          {!isCollapsed && (
            <div>
              
            </div>
          )}
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className={isCollapsed ? "sr-only" : ""}>
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-2">
              {navigationItems
                .filter(item => user?.role !== 'coach' || item.title !== 'Submit Performance')
                .map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild className="h-12">
                      <NavLink 
                        to={item.url} 
                        end 
                        className={getNavClassName(isActive)}
                      >
                        <item.icon className={`h-5 w-5 ${
                          isActive ? "text-primary-foreground" : "text-muted-foreground"
                        }`} />
                        {!isCollapsed && (
                          <span className={`font-medium ${
                            isActive ? "text-primary-foreground" : "text-foreground"
                          }`}>
                            {item.title === "My Plan" && user?.role === 'coach' ? 'Team Plans' : item.title}
                          </span>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="flex-1" />

        {/* Logout Section */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild className="h-12">
                  <button 
                    onClick={() => {
                      // Navigate to login page
                      navigate('/login');
                    }}
                    className="w-full text-destructive hover:bg-destructive/10 transition-athletic"
                  >
                    <LogOut className="h-5 w-5" />
                    {!isCollapsed && <span className="font-medium">Logout</span>}
                  </button>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
