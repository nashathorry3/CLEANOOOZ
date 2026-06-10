"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Activity,
  Calendar,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
  UserSquare2,
  X,
} from "lucide-react";
import type { UserRole } from "@prisma/client";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";

type NavItem = {
  href: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  minRole: UserRole;
};

const NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard, minRole: "EMPLOYEE" },
  { href: "/clients", labelKey: "clients", icon: Users, minRole: "MANAGER" },
  { href: "/employees", labelKey: "employees", icon: UserSquare2, minRole: "MANAGER" },
  { href: "/jobs", labelKey: "jobs", icon: ClipboardList, minRole: "EMPLOYEE" },
  { href: "/calendar", labelKey: "calendar", icon: Calendar, minRole: "EMPLOYEE" },
  { href: "/attendance", labelKey: "attendance", icon: Clock, minRole: "EMPLOYEE" },
  { href: "/invoices", labelKey: "invoices", icon: FileText, minRole: "MANAGER" },
  { href: "/activity", labelKey: "activity", icon: Activity, minRole: "MANAGER" },
  { href: "/billing", labelKey: "billing", icon: CreditCard, minRole: "ADMIN" },
  { href: "/settings", labelKey: "settings", icon: Settings, minRole: "ADMIN" },
];

const ROLE_RANK: Record<UserRole, number> = { EMPLOYEE: 0, MANAGER: 1, ADMIN: 2 };

export function Sidebar({
  role,
  companyName,
}: {
  role: UserRole;
  companyName: string;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useUiStore();

  const items = NAV.filter((item) => ROLE_RANK[role] >= ROLE_RANK[item.minRole]);

  const nav = (
    <nav className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          <span className="text-lg font-bold text-white">CleanFlow</span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-white lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
      <div className="px-4 pb-2 text-xs uppercase tracking-wider text-sidebar-foreground/60">
        {companyName}
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-sidebar-accent hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden w-60 shrink-0 lg:block">{nav}</aside>
      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64">{nav}</aside>
        </div>
      )}
    </>
  );
}
