"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Lightbulb,
  PlusCircle,
  ArrowLeftRight,
  Wallet,
  Bell,
  MessageCircle,
  Settings,
  LogOut,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/components/providers/auth-provider";
import { useProfile } from "@/hooks/use-profile";
import { useUnreadCounts } from "@/hooks/use-unread-counts";

const navItems = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/marketplace", label: "Marketplace", icon: Search },
  { href: "/my-skills", label: "My Skills", icon: Lightbulb },
  { href: "/post-skill", label: "Post Skill", icon: PlusCircle },
  { href: "/requests", label: "Requests", icon: ArrowLeftRight },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/notifications", label: "Notifications", icon: Bell, countKey: "notifications" as const },
  { href: "/conversations", label: "Messages", icon: MessageCircle, countKey: "messages" as const },
];

const bottomItems = [
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { logout, uid } = useAuth();
  const { profile } = useProfile();
  const { unreadMessages, unreadNotifications } = useUnreadCounts();

  const counts = {
    messages: unreadMessages,
    notifications: unreadNotifications,
  };

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-60 bg-bg-card border-r border-border flex flex-col z-40">
      {/* Logo */}
      <div className="p-5">
        <Link href="/dashboard" className="text-xl font-bold text-accent-ink">
          $wap
        </Link>
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const count = item.countKey ? counts[item.countKey] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent-muted text-accent-ink"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {count > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.5 text-xs text-white min-w-[20px] text-center">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-border p-3 space-y-0.5">
        {bottomItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent-muted text-accent-ink"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          Sign Out
        </button>

        {/* User info */}
        <Link
          href={uid ? `/profile?uid=${uid}` : "#"}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 mt-2 hover:bg-bg-elevated transition-colors"
        >
          <Avatar src={profile?.photo_url} name={profile?.display_name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text-primary truncate">
              {profile?.display_name || "User"}
            </p>
            <p className="text-xs text-text-muted truncate">
              {profile?.email}
            </p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
