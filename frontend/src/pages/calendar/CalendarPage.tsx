"use client"

import { useMemo, useState } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useApi } from "@/hooks/use-api"
import { WO_PRIORITY_META, type WorkOrderItem } from "@/pages/work-orders/WorkOrdersPage"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export default function CalendarPage() {
  const today = new Date()
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const { data: orders } = useApi<WorkOrderItem[]>("/work-orders")

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })

  const days = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const startOffset = (first.getDay() + 6) % 7 // Monday-first
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()
    const cells: (Date | null)[] = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d))
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }, [cursor])

  const byDay = useMemo(() => {
    const map = new Map<string, WorkOrderItem[]>()
    for (const wo of orders ?? []) {
      if (!wo.dueDate) continue
      const key = wo.dueDate.slice(0, 10)
      map.set(key, [...(map.get(key) ?? []), wo])
    }
    return map
  }, [orders])

  const keyOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

  const isToday = (d: Date) => d.toDateString() === today.toDateString()

  return (
    <div>
      <PageHeader
        title="Maintenance Calendar"
        subtitle="Work orders plotted by due date."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-36 text-center text-sm font-medium text-foreground">{monthLabel}</span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        }
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <div className="grid grid-cols-7 border-b border-border bg-muted/50">
          {WEEKDAYS.map((day) => (
            <div key={day} className="px-2 py-2 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((date, i) => (
            <div
              key={i}
              className={cn(
                "min-h-24 border-b border-r border-border p-1.5 [&:nth-child(7n)]:border-r-0",
                !date && "bg-muted/20",
                date && isToday(date) && "bg-primary/5"
              )}
            >
              {date && (
                <>
                  <span
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs",
                      isToday(date) ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"
                    )}
                  >
                    {date.getDate()}
                  </span>
                  <div className="mt-1 flex flex-col gap-1">
                    {(byDay.get(keyOf(date)) ?? []).slice(0, 3).map((wo) => (
                      <div key={wo.id} title={`${wo.number} — ${wo.title}`}>
                        <Badge tone={WO_PRIORITY_META[wo.priority]?.tone ?? "neutral"} className="w-full justify-start truncate">
                          <span className="truncate">{wo.title}</span>
                        </Badge>
                      </div>
                    ))}
                    {(byDay.get(keyOf(date))?.length ?? 0) > 3 && (
                      <span className="px-1 text-[10px] text-muted-foreground">
                        +{(byDay.get(keyOf(date))?.length ?? 0) - 3} more
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
