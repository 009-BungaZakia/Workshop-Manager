import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Wrench,
  Users,
  Package,
  Receipt,
  FileText,
  LogOut,
  Settings,
  Car
} from "lucide-react";

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  if (!user) return null;

  const adminLinks = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/items", label: "Inventory", icon: Package },
    { href: "/admin/employees", label: "Employees", icon: Users },
    { href: "/admin/transactions", label: "Transactions", icon: Receipt },
  ];

  const montirLinks = [
    { href: "/montir/dashboard", label: "Work Orders", icon: Wrench },
    { href: "/montir/services", label: "All Services", icon: FileText },
  ];

  const customerLinks = [
    { href: "/customer/dashboard", label: "My Vehicle", icon: Car },
    { href: "/customer/request-service", label: "Request Service", icon: Wrench },
  ];

  const links = 
    user.role === "admin" ? adminLinks :
    user.role === "montir" ? montirLinks :
    customerLinks;

  return (
    <div className="flex h-screen w-64 flex-col border-r bg-card shadow-sm fixed left-0 top-0">
      <div className="p-6">
        <h2 className="text-2xl font-bold tracking-tight text-primary font-display">
          AutoWorks
        </h2>
        <p className="text-sm text-muted-foreground mt-1 capitalize">{user.role} Portal</p>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {link.label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
        >
          <LogOut className="h-5 w-5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
