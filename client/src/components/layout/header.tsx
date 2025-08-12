import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import { Search, Bell, Moon, Sun, User, LogOut, Truck, LayoutDashboard, Users, Package, FileText, TrendingUp, MessageSquare, ChevronDown, Building2, ShoppingCart, Upload, UserCog, Settings, TestTube, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";


interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useLocation();
  const [isCRMMode, setIsCRMMode] = useState(location.startsWith('/crm'));

  // Update CRM mode when location changes
  useEffect(() => {
    setIsCRMMode(location.startsWith('/crm'));
  }, [location]);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const switchToOperations = () => {
    setIsCRMMode(false);
    setLocation("/");
  };

  const switchToCRM = () => {
    setIsCRMMode(true);
    setLocation("/crm");
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return "U";
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  const operationsNavigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard, current: location === "/" },
    { name: "Clients", href: "/clients", icon: Users, current: location === "/clients" },
    { name: "Loads", href: "/loads", icon: Package, current: location === "/loads" },
    { name: "Documents", href: "/documents", icon: FileText, current: location === "/documents" },
    { name: "Revenue", href: "/revenue", icon: TrendingUp, current: location === "/revenue" },
    { name: "Messages", href: "/messages", icon: MessageSquare, current: location === "/messages" },
  ];

  const crmNavigation = [
    { name: "Dashboard", href: "/crm", icon: LayoutDashboard, current: location === "/crm" },
    { name: "Prospects", href: "/crm/prospects", icon: Users, current: location === "/crm/prospects" },
    { name: "Carriers", href: "/crm/carriers", icon: Truck, current: location === "/crm/carriers" },
    { name: "Marketplace", href: "/crm/marketplace", icon: ShoppingCart, current: location === "/crm/marketplace" },
  ];

  const navigation = isCRMMode ? crmNavigation : operationsNavigation;

  return (
    <header className={cn("bg-background border-b border-border", className)}>
      <div className="px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Logo with Mode Dropdown */}
          <div className="flex items-center space-x-3">
            <div className="bg-primary p-2 rounded-lg">
              <Truck className="h-5 w-5 text-primary-foreground" />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2 p-0 h-auto">
                  <h1 className="text-lg font-bold text-foreground">
                    Dispatch<span className="text-primary">Thrive</span>
                  </h1>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem 
                  onClick={switchToOperations}
                  className={!isCRMMode ? "bg-primary/10" : ""}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Operations
                  {!isCRMMode && <span className="ml-auto text-xs">✓</span>}
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={switchToCRM}
                  className={isCRMMode ? "bg-primary/10" : ""}
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  CRM
                  {isCRMMode && <span className="ml-auto text-xs">✓</span>}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Business Name - Centered */}
          <div className="flex-1 flex justify-center">
            {user?.businessName && (
              <h1 className="text-lg font-semibold text-primary">{user.businessName}</h1>
            )}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-1 flex-shrink-0">
            {/* Search Bar */}
            <div className="hidden md:flex items-center mr-2">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64 pl-9 h-8"
                />
                <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* Theme Toggle - Only shown for authenticated users */}
            {user && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-8 w-8"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
            )}

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 relative"
                >
                  <Bell className="h-4 w-4" />
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center p-0 text-xs"
                  >
                    3
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
                <div className="p-3 border-b">
                  <h3 className="font-semibold">Notifications</h3>
                  <p className="text-xs text-muted-foreground">Recent activity and updates</p>
                </div>
                <div className="p-2">
                  <div className="space-y-2">
                    <div className="p-3 hover:bg-muted/50 rounded-lg cursor-pointer">
                      <div className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">New load assignment</p>
                          <p className="text-xs text-muted-foreground">Load #L-001 has been assigned to your client</p>
                          <p className="text-xs text-muted-foreground">2 hours ago</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 hover:bg-muted/50 rounded-lg cursor-pointer">
                      <div className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">Document uploaded</p>
                          <p className="text-xs text-muted-foreground">Insurance certificate uploaded for ABC Trucking</p>
                          <p className="text-xs text-muted-foreground">5 hours ago</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 hover:bg-muted/50 rounded-lg cursor-pointer">
                      <div className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-muted-foreground rounded-full mt-2 flex-shrink-0"></div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">New message received</p>
                          <p className="text-xs text-muted-foreground">You have a new message from John Smith</p>
                          <p className="text-xs text-muted-foreground">1 day ago</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-3 border-t">
                  <Button variant="ghost" className="w-full text-xs" size="sm">
                    View all notifications
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Dropdown - Just Avatar */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold text-xs">
                    {getInitials(user?.firstName || undefined, user?.lastName || undefined)}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                {user?.role === 'admin' && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/upload">
                      <Shield className="mr-2 h-4 w-4" />
                      Admin Panel
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => window.location.href = '/api/logout'}
                  className="text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
