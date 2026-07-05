"use client"

import { useState } from "react"
import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { Logo } from "@/components/shared/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { cn } from "@/lib/utils"
import { ROLE_LABELS, type Role } from "@/types"
import {
  LayoutDashboard,
  Wrench,
  ClipboardList,
  CalendarDays,
  Package,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react"

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles?: Role[]
  soon?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/equipment", label: "Equipment", icon: Wrench },
  { to: "/work-orders", label: "Work Orders", icon: ClipboardList },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  {
    to: "/inventory",
    label: "Inventory",
    icon: Package,
    roles: ["super_admin", "org_admin", "maintenance_manager", "inventory_manager"],
  },
  {
    to: "/reports",
    label: "Reports",
    icon: BarChart3,
    roles: ["super_admin", "org_admin", "maintenance_manager", "auditor"],
  },
  { to: "/team", label: "Team", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
]

export default function AppLayout() {
  const { user, organization, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)))

  async function handleLogout() {
    await logout()
    navigate("/login", { replace: true })
  }

  const initials = user ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() : ""

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo className="text-sidebar-accent-foreground" />
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="size-5" />
        </button>
      </div>

      {organization && (
        <div className="mx-4 mb-4 rounded-lg border border-border bg-card px-3 py-2.5">
          <p className="text-xs text-muted-foreground">Workspace</p>
          <p className="truncate text-sm font-medium text-foreground">{organization.name}</p>
        </div>
      )}

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3">
        <ul className="flex flex-col gap-1">
          {visibleItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.soon ? "#" : item.to}
                onClick={(e) => {
                  if (item.soon) e.preventDefault()
                  else setMobileOpen(false)
                }}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive && !item.soon
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : item.soon
                        ? "cursor-default text-sidebar-foreground/40"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  )
                }
                aria-disabled={item.soon || undefined}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.soon && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Soon
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-sidebar-accent-foreground">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/70">{user ? ROLE_LABELS[user.role] : ""}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-svh bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar md:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-border bg-sidebar shadow-xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-8">
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <div className="hidden md:block" />
          <ThemeToggle />
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
