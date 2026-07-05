"use client"

import { useMemo, useState, type FormEvent } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Modal } from "@/components/ui/modal"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { useApi } from "@/hooks/use-api"
import { api, getApiErrorMessage } from "@/services/api"
import { useAuth } from "@/contexts/AuthContext"
import type { User } from "@/types"
import type { EquipmentItem } from "@/pages/equipment/EquipmentPage"
import { Plus, Search, Pencil, Trash2, ClipboardList } from "lucide-react"

export const WO_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  open: { label: "Open", tone: "info" },
  in_progress: { label: "In Progress", tone: "warning" },
  on_hold: { label: "On Hold", tone: "neutral" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
}

export const WO_PRIORITY_META: Record<string, { label: string; tone: BadgeTone }> = {
  low: { label: "Low", tone: "neutral" },
  medium: { label: "Medium", tone: "info" },
  high: { label: "High", tone: "warning" },
  critical: { label: "Critical", tone: "danger" },
}

const TYPES = ["preventive", "corrective", "inspection", "emergency"]

export interface WorkOrderItem {
  id: string
  number: string
  title: string
  description: string
  type: string
  priority: string
  status: string
  equipment?: { _id: string; name: string; assetTag: string } | null
  assignedTo?: { _id: string; firstName: string; lastName: string } | null
  dueDate?: string | null
}

const EMPTY_FORM = {
  title: "",
  description: "",
  type: "corrective",
  priority: "medium",
  status: "open",
  equipment: "",
  assignedTo: "",
  dueDate: "",
}

export default function WorkOrdersPage() {
  const { user } = useAuth()
  const isManager = user && ["super_admin", "org_admin", "maintenance_manager"].includes(user.role)
  const canCreate = isManager || user?.role === "technician"

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (search) p.set("search", search)
    if (statusFilter) p.set("status", statusFilter)
    const qs = p.toString()
    return `/work-orders${qs ? `?${qs}` : ""}`
  }, [search, statusFilter])

  const { data: orders, isLoading, mutate } = useApi<WorkOrderItem[]>(query)
  const { data: equipment } = useApi<EquipmentItem[]>("/equipment")
  const { data: team } = useApi<User[]>(isManager ? "/team" : null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<WorkOrderItem | null>(null)
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError(null)
    setModalOpen(true)
  }

  function openEdit(wo: WorkOrderItem) {
    setEditing(wo)
    setForm({
      title: wo.title,
      description: wo.description,
      type: wo.type,
      priority: wo.priority,
      status: wo.status,
      equipment: wo.equipment?._id ?? "",
      assignedTo: wo.assignedTo?._id ?? "",
      dueDate: wo.dueDate ? wo.dueDate.slice(0, 10) : "",
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await api.patch(`/work-orders/${editing.id}`, form)
      } else {
        await api.post("/work-orders", form)
      }
      setModalOpen(false)
      mutate()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function quickStatus(wo: WorkOrderItem, status: string) {
    try {
      await api.patch(`/work-orders/${wo.id}`, { status })
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  async function handleDelete(wo: WorkOrderItem) {
    if (!window.confirm(`Delete ${wo.number} "${wo.title}"?`)) return
    try {
      await api.delete(`/work-orders/${wo.id}`)
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const isOverdue = (wo: WorkOrderItem) =>
    wo.dueDate && !["completed", "cancelled"].includes(wo.status) && new Date(wo.dueDate) < new Date()

  return (
    <div>
      <PageHeader
        title="Work Orders"
        subtitle="Create, assign, and track maintenance work across your team."
        action={
          canCreate ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> New work order
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or number..."
            className="pl-9"
            aria-label="Search work orders"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44" aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(WO_STATUS_META).map(([value, meta]) => (
            <option key={value} value={value}>
              {meta.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Loading work orders...</p>
        ) : !orders?.length ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No work orders yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">Create your first work order to start tracking maintenance tasks.</p>
            {canCreate && (
              <Button onClick={openCreate} size="sm" className="mt-1">
                <Plus className="size-4" /> New work order
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Work order</th>
                  <th className="px-4 py-3 font-medium">Equipment</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Due</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((wo) => (
                  <tr key={wo.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="max-w-52 px-4 py-3">
                      <p className="truncate font-medium text-foreground">{wo.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">{wo.number}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{wo.equipment?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {wo.assignedTo ? `${wo.assignedTo.firstName} ${wo.assignedTo.lastName}` : "Unassigned"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={WO_PRIORITY_META[wo.priority]?.tone ?? "neutral"}>
                        {WO_PRIORITY_META[wo.priority]?.label ?? wo.priority}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {wo.dueDate ? (
                        <span className={isOverdue(wo) ? "font-medium text-destructive" : "text-muted-foreground"}>
                          {new Date(wo.dueDate).toLocaleDateString()}
                          {isOverdue(wo) && " (overdue)"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        value={wo.status}
                        onChange={(e) => quickStatus(wo, e.target.value)}
                        className="h-8 w-36 text-xs"
                        aria-label={`Status for ${wo.number}`}
                      >
                        {Object.entries(WO_STATUS_META).map(([value, meta]) => (
                          <option key={value} value={value}>
                            {meta.label}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {isManager && (
                          <>
                            <Button variant="ghost" size="icon" onClick={() => openEdit(wo)} aria-label={`Edit ${wo.number}`}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(wo)} aria-label={`Delete ${wo.number}`}>
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.number}` : "New work order"}
        description={editing ? undefined : "Describe the task and assign it to a technician."}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          )}
          <FormField label="Title" htmlFor="wo-title">
            <Input id="wo-title" value={form.title} onChange={set("title")} required placeholder="Replace HVAC filter" />
          </FormField>
          <FormField label="Description" htmlFor="wo-desc">
            <Textarea id="wo-desc" value={form.description} onChange={set("description")} placeholder="Details, steps, safety notes..." />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Type" htmlFor="wo-type">
              <Select id="wo-type" value={form.type} onChange={set("type")}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Priority" htmlFor="wo-priority">
              <Select id="wo-priority" value={form.priority} onChange={set("priority")}>
                {Object.entries(WO_PRIORITY_META).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Equipment" htmlFor="wo-equipment">
              <Select id="wo-equipment" value={form.equipment} onChange={set("equipment")}>
                <option value="">None</option>
                {equipment?.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} ({eq.assetTag})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Assign to" htmlFor="wo-assignee">
              <Select id="wo-assignee" value={form.assignedTo} onChange={set("assignedTo")}>
                <option value="">Unassigned</option>
                {team?.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.firstName} {member.lastName}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Due date" htmlFor="wo-due">
              <Input id="wo-due" type="date" value={form.dueDate} onChange={set("dueDate")} />
            </FormField>
            {editing && (
              <FormField label="Status" htmlFor="wo-status">
                <Select id="wo-status" value={form.status} onChange={set("status")}>
                  {Object.entries(WO_STATUS_META).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Create work order"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
