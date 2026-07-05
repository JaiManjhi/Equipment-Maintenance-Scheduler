"use client"

import { PageHeader } from "@/components/shared/page-header"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { useApi } from "@/hooks/use-api"
import { WO_STATUS_META, WO_PRIORITY_META } from "@/pages/work-orders/WorkOrdersPage"
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts"
import { Wrench, ClipboardList, Package, Users, AlertTriangle } from "lucide-react"

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-popover px-4 py-3 shadow-elevated">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-1.5">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-2 text-sm text-popover-foreground">
              <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="text-sm font-semibold tabular-nums text-popover-foreground">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

interface Summary {
  equipment: { total: number; byStatus: Record<string, number> }
  workOrders: { byStatus: Record<string, number>; byPriority: Record<string, number>; overdue: number }
  trend: { month: string; created: number; completed: number }[]
  inventory: { total: number; lowStock: number }
  team: { total: number }
  recentWorkOrders: {
    id: string
    number: string
    title: string
    status: string
    priority: string
    assignedTo?: { firstName: string; lastName: string } | null
  }[]
}

function StatCard({ icon: Icon, label, value, sub, subTone }: { icon: React.ElementType; label: string; value: string | number; sub?: string; subTone?: BadgeTone }) {
  return (
    <div className="group rounded-xl border border-border bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums text-card-foreground">{value}</p>
      {sub && (
        <div className="mt-3">
          <Badge tone={subTone ?? "neutral"}>{sub}</Badge>
        </div>
      )}
    </div>
  )
}

export default function ReportsPage() {
  const { data, isLoading } = useApi<Summary>("/reports/summary")

  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Reports" subtitle="Operational overview of your maintenance program." />
        <p className="p-8 text-center text-sm text-muted-foreground">Loading reports...</p>
      </div>
    )
  }

  const openCount = (data.workOrders.byStatus.open ?? 0) + (data.workOrders.byStatus.in_progress ?? 0) + (data.workOrders.byStatus.on_hold ?? 0)
  const completed = data.workOrders.byStatus.completed ?? 0
  const trendData = data.trend.map((t) => ({
    ...t,
    month: new Date(`${t.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" }),
  }))

  return (
    <div>
      <PageHeader title="Reports" subtitle="Operational overview of your maintenance program." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Wrench} label="Total assets" value={data.equipment.total} sub={`${data.equipment.byStatus.down ?? 0} down`} subTone={(data.equipment.byStatus.down ?? 0) > 0 ? "danger" : "success"} />
        <StatCard icon={ClipboardList} label="Open work orders" value={openCount} sub={`${data.workOrders.overdue} overdue`} subTone={data.workOrders.overdue > 0 ? "danger" : "success"} />
        <StatCard icon={Package} label="Inventory items" value={data.inventory.total} sub={`${data.inventory.lowStock} low stock`} subTone={data.inventory.lowStock > 0 ? "warning" : "success"} />
        <StatCard icon={Users} label="Team members" value={data.team.total} sub={`${completed} WOs completed`} subTone="info" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-6 shadow-card lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-card-foreground">Work order activity</h2>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" /> Created
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-success" /> Completed
              </span>
            </div>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">Last 6 months</p>
          <div className="mt-5 h-64">
            {trendData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--success)" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="var(--success)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 8" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} dy={8} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--ring)", strokeWidth: 1, strokeDasharray: "4 4" }} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    fill="url(#gradCreated)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="var(--success)"
                    strokeWidth={2.5}
                    fill="url(#gradCompleted)"
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No work order activity yet.</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-card">
            <h2 className="text-base font-semibold text-card-foreground">Open by priority</h2>
            <div className="mt-4 flex flex-col gap-4">
              {(() => {
                const total = Object.values(data.workOrders.byPriority).reduce((a, b) => a + b, 0) || 1
                const barColor: Record<string, string> = {
                  urgent: "bg-destructive",
                  high: "bg-warning",
                  medium: "bg-primary",
                  low: "bg-success",
                }
                return Object.entries(WO_PRIORITY_META).map(([key, meta]) => {
                  const count = data.workOrders.byPriority[key] ?? 0
                  return (
                    <div key={key} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{meta.label}</span>
                        <span className="text-sm font-semibold tabular-nums text-foreground">{count}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor[key] ?? "bg-primary"}`}
                          style={{ width: `${Math.round((count / total) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              })()}
            </div>
          </div>
          {data.workOrders.overdue > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
              <p className="text-sm text-foreground">
                <span className="font-semibold">{data.workOrders.overdue} work order{data.workOrders.overdue === 1 ? " is" : "s are"} overdue.</span>{" "}
                Review the work orders list and reassign as needed.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-border bg-card shadow-card">
        <h2 className="border-b border-border px-5 py-4 text-sm font-semibold text-card-foreground">Recent work orders</h2>
        {data.recentWorkOrders.length ? (
          <ul>
            {data.recentWorkOrders.map((wo) => (
              <li key={wo.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{wo.title}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {wo.number}
                    {wo.assignedTo ? ` · ${wo.assignedTo.firstName} ${wo.assignedTo.lastName}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge tone={WO_PRIORITY_META[wo.priority]?.tone ?? "neutral"}>{WO_PRIORITY_META[wo.priority]?.label}</Badge>
                  <Badge tone={WO_STATUS_META[wo.status]?.tone ?? "neutral"}>{WO_STATUS_META[wo.status]?.label}</Badge>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">No work orders yet.</p>
        )}
      </div>
    </div>
  )
}
