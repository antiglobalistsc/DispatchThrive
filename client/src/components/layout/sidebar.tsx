import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Truck, 
  LayoutDashboard, 
  Users, 
  Package, 
  FileText, 
  TrendingUp, 
  MessageSquare,
  ArrowRight,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const navigation = [
    {
      name: "Dashboard",
      href: "/",
      icon: LayoutDashboard,
      current: location === "/",
    },
    {
      name: "Clients",
      href: "/clients",
      icon: Users,
      current: location === "/clients",
    },
    {
      name: "Load Management",
      href: "/loads",
      icon: Package,
      current: location === "/loads",
    },
    {
      name: "Documents",
      href: "/documents",
      icon: FileText,
      current: location === "/documents",
    },
    {
      name: "Revenue",
      href: "/revenue",
      icon: TrendingUp,
      current: location === "/revenue",
    },
    {
      name: "Messages",
      href: "/messages",
      icon: MessageSquare,
      current: location === "/messages",
    },
  ];

  const sidebarContent = (
    <>
      {/* Logo and Brand */}
      <div className="p-6 border-b border-border/20">
        <div className="flex items-center space-x-3">
          <div className="bg-primary p-2 rounded-lg">
            <Truck className="text-primary-foreground text-xl h-6 w-6" />
          </div>
          <div>
            <h1 className="text-card-foreground font-bold text-lg">Effective</h1>
            <p className="text-muted-foreground text-sm">Dispatch</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => (
          <Link key={item.name} href={item.href}>
            <div
              className={cn(
                "flex items-center space-x-3 p-3 rounded-lg transition-colors cursor-pointer",
                item.current
                  ? "text-primary bg-primary/10 border-l-4 border-primary"
                  : "text-muted-foreground hover:text-card-foreground hover:bg-muted/50"
              )}
              onClick={() => setIsOpen(false)}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.name}</span>
            </div>
          </Link>
        ))}
      </nav>

      {/* Upgrade Section */}
      <div className="p-4 border-t border-border/20">
        <div className="bg-gradient-to-r from-primary to-primary/80 p-4 rounded-lg text-center">
          <h3 className="text-primary-foreground font-semibold mb-2">Ready to Scale?</h3>
          <p className="text-primary-foreground/80 text-sm mb-3">Upgrade to Pro for advanced features</p>
          <Button className="bg-primary-foreground text-primary px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-foreground/90 transition-colors w-full">
            Upgrade Now
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="text-gray-600 dark:text-gray-300"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </div>

      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "bg-card border-r border-border min-h-screen fixed lg:relative lg:flex flex-col z-30 transform lg:transform-none transition-transform",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          className
        )}
        style={{ width: "256px" }}
      >
        {sidebarContent}
      </div>
    </>
  );
}
