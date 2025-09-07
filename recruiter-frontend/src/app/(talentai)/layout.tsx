"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Zap, User, Menu, Bell, Settings, X, Users, BarChart, Briefcase, LogOut, Shield, UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth-api";
import { companyService } from "@/services/company-api";
import type { Recruiter } from "@/services/auth-api";
import type { Company } from "@/services/company-api";

type NavItem = { title: string; url: string; icon: any };

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<Recruiter | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  // Dynamic navigation based on user role
  const navigationItems: NavItem[] = useMemo(() => {
    const baseItems = [
      { title: "Dashboard", url: "/dashboard", icon: Briefcase },
      { title: "Analytics", url: "/analytics", icon: BarChart },
      { title: "Profile", url: "/recruiterprofile", icon: User },
    ];

    // Add admin-only items
    if (user?.role === 'admin' || user?.can_manage_recruiters) {
      baseItems.push({ title: "Team Management", url: "/team", icon: Users });
    }

    return baseItems;
  }, [user]);

  const isActive = (url: string) => pathname === url || pathname.startsWith(`${url}/`);

  // Load user data on mount
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const currentUser = await authService.getCurrentProfile();
      setUser(currentUser);
      
      if (currentUser.company_id) {
        const companyData = await companyService.getCompany(currentUser.company_id);
        setCompany(companyData);
      }
    } catch (error) {
      console.error("Failed to load user data:", error);
      // If failed to load user, redirect to login
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      router.push('/login');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  useMemo(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSidebarOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);


  return (
    <div className="h-screen overflow-hidden bg-gradient-to-b from-gray-50 to-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-gradient-to-r focus:from-[#667eea] focus:to-[#764ba2] focus:px-3 focus:py-1.5 focus:text-white"
      >
        Skip to content
      </a>

      <div className="grid h-full grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)] min-h-0">
        {/* Sidebar */}
        <aside
          className={cn(
            "hidden lg:flex lg:flex-col lg:border-r lg:border-gray-200 lg:bg-white lg:shadow-sm",
            "lg:static lg:translate-x-0",
            "fixed inset-y-0 left-0 z-50 w-72 translate-x-[-100%] bg-white/90 shadow-sm transition-transform duration-300 ease-in-out",
            sidebarOpen && "translate-x-0",
            "overflow-hidden"
          )}
          aria-label="Primary"
        >
          {/* Sidebar header */}
          <div className="flex-shrink-0 border-b border-gray-200 bg-gradient-to-r from-[#667eea] to-[#764ba2] px-5 py-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/20 backdrop-blur-sm shadow-sm">
                  <Zap className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold leading-tight">{company?.display_name || "TalentAI"}</h2>
                  <p className="text-xs text-white/80">TalentAI - AI-Powered Recruitment</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-lg text-white hover:bg-white/15 lg:hidden"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Sidebar nav */}
          <div className="flex flex-1 flex-col px-3 py-4">
            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Navigation
            </p>
            <nav className="space-y-1">
              {navigationItems.map((item) => {
                const ActiveIcon = item.icon;
                const active = isActive(item.url);
                return (
                  <Link
                    key={item.title}
                    href={item.url}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "group flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition-all",
                      active
                        ? "bg-gradient-to-r from-[#667eea]/10 to-[#764ba2]/10 text-[#667eea] shadow-sm border border-[#667eea]/20"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <ActiveIcon
                      className={cn(
                        "h-4 w-4 transition-colors",
                        active ? "text-[#667eea]" : "text-gray-400 group-hover:text-gray-600"
                      )}
                    />
                    <span className="truncate font-medium">{item.title}</span>
                  </Link>
                );
              })}
            </nav>


            {/* User */}
            <div className="mt-auto space-y-2">
              {/* Admin badge if applicable */}
              {user?.role === 'admin' && (
                <div className="rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-amber-600" />
                    <span className="text-xs font-semibold text-amber-800">Administrator</span>
                  </div>
                </div>
              )}
              
              <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {user ? `${user.first_name} ${user.last_name}` : "Loading..."}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {user?.job_title || "Recruiter"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-lg text-gray-600 hover:bg-gray-100"
                    onClick={handleLogout}
                    aria-label="Logout"
                    title="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <button
            aria-label="Close sidebar overlay"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-sm lg:hidden"
          />
        )}

        {/* Main content */}
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
          <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/80 px-4 py-3 backdrop-blur-sm lg:hidden">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-lg text-gray-700 hover:bg-gray-100"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <h1 className="text-base font-semibold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">TalentAI Recruiter</h1>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-lg text-gray-700 hover:bg-gray-100"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </Button>
            </div>
          </header>

          <main id="main" className="min-h-0 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
