"use client"

import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useApi } from "@/hooks/use-api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Wrench, ClipboardList, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react"

interface Summary {
  equipment: { total: number; byStatus: Record<string, number> }
  workOrders: { byStatus: Record<string, number>; byPriority: Record<string, number>; overdue: number }
  trend: { month: string; created: number; completed: number }[]
  inventory: { total: number; lowStock: number }
  team: { total: number }
}

interface WorkOrderRow {
  _id: string
  number: string
  title: string
  status: string
  priority: string
}

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "destructive"> = {
  open: "default",
  in_progress: "warning",
  completed: "success",
  cancelled: "destructive",
}

export default function DashboardPage() {
  const { user, organization } = useAuth()
  const { data: summary } = useApi<Summary>("/reports/summary")
  const { data: recent } = useApi<WorkOrderRow[]>("/work-orders?limit=5")

  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"

  const wo = summary?.workOrders
  const openCount = (wo?.byStatus?.open ?? 0) + (wo?.byStatus?.in_progress ?? 0)
  const thisMonth = summary?.trend?.[summary.trend.length - 1]

  const stats = [
    {
      label: "Total Equipment",
      value: summary?.equipment?.total ?? 0,
      icon: Wrench,
      hint: "Assets registered",
      to: "/equipment",
    },
    {
      label: "Open Work Orders",
      value: openCount,
      icon: ClipboardList,
      hint: "Awaiting action",
      to: "/work-orders",
    },
    {
      label: "Overdue Tasks",
      value: wo?.overdue ?? 0,
      icon: AlertTriangle,
      hint: "Past due date",
      to: "/work-orders",
    },
    {
      label: "Completed This Month",
      value: thisMonth?.completed ?? 0,
      icon: CheckCircle2,
      hint: "Work orders closed",
      to: "/reports",
    },
  ]

  const recentOrders = (recent ?? []).slice(0, 5)

  return (
    <div className="flex w-full flex-col gap-10">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground text-balance">
          {greeting}, {user?.firstName}
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Here&apos;s what&apos;s happening at {organization?.name ?? "your workspace"} today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} to={stat.to} className="group">
            <Card className="transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-elevated">
              <CardContent className="flex flex-col gap-4 p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <stat.icon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-4xl font-semibold tracking-tight tabular-nums text-foreground">{stat.value}</span>
                  <span className="text-xs text-muted-foreground">{stat.hint}</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent work orders</CardTitle>
            <Link
              to="/work-orders"
              className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No work orders yet. Create your first one from the Work Orders page.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {recentOrders.map((order) => (
                  <li key={order._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-foreground">{order.title}</span>
                      <span className="font-mono text-xs text-muted-foreground">{order.number}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={order.priority === "critical" || order.priority === "high" ? "warning" : "default"}>
                        {order.priority}
                      </Badge>
                      <Badge variant={STATUS_VARIANT[order.status] ?? "default"}>{order.status.replace("_", " ")}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {[
              { to: "/equipment", label: "Register equipment", icon: Wrench },
              { to: "/work-orders", label: "Create a work order", icon: ClipboardList },
              { to: "/inventory", label: "Manage inventory", icon: CheckCircle2 },
              { to: "/team", label: "Invite team members", icon: ArrowRight },
            ].map((action) => (
              <Link
                key={action.to + action.label}
                to={action.to}
                className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-muted"
              >
                <action.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                {action.label}
              </Link>
            ))}
            {summary && summary.inventory.lowStock > 0 && (
              <p className="mt-2 rounded-lg bg-destructive/10 px-4 py-3 text-xs text-destructive">
                {summary.inventory.lowStock} inventory {summary.inventory.lowStock === 1 ? "item is" : "items are"} low
                on stock.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
