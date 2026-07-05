import type { ReactNode } from "react"

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground text-balance">{title}</h1>
        {subtitle && <p className="text-base text-muted-foreground leading-relaxed">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
