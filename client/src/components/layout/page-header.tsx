import { cn } from "@/lib/utils";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  FileText, 
  DollarSign, 
  MessageSquare,
  Search,
  Bell,
  Sun,
  Moon,
  CreditCard,
  ShoppingCart,
  Truck
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";

interface PageHeaderProps {
  className?: string;
}

export function PageHeader({ className }: PageHeaderProps) {
  const [location] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const { theme } = useTheme();

  // Determine if we're in CRM mode based on current route
  const isCRMMode = location.startsWith('/crm');

  const operationsNavigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard, current: location === "/" },
    { name: "Clients", href: "/clients", icon: Users, current: location === "/clients" },
    { name: "Loads", href: "/loads", icon: Package, current: location === "/loads" },
    { name: "Documents", href: "/documents", icon: FileText, current: location === "/documents" },
    { name: "Revenue", href: "/revenue", icon: DollarSign, current: location === "/revenue" },
    { name: "Messages", href: "/messages", icon: MessageSquare, current: location === "/messages" },
  ];

  const crmNavigation = [
    { name: "CRM Dashboard", href: "/crm", icon: LayoutDashboard, current: location === "/crm" },
    { name: "Owner Operators", href: "/crm/prospects", icon: Users, current: location === "/crm/prospects" },
    { name: "Carriers", href: "/crm/carriers", icon: Truck, current: location === "/crm/carriers" },
    { name: "Marketplace", href: "/crm/marketplace", icon: ShoppingCart, current: location === "/crm/marketplace" },
  ];

  const navigation = isCRMMode ? crmNavigation : operationsNavigation;

  return (
    <div className={cn("bg-background border-b border-border px-6 py-3", className)}>
      <div className="flex items-center justify-center">
        {/* Navigation */}
        <nav className="flex items-center space-x-1">
          {navigation.map((item) => (
            <Link key={item.name} href={item.href}>
              <Button
                variant={item.current ? "default" : "ghost"}
                size="sm"
                className="flex items-center space-x-2"
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Button>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}