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
import { Plus, Search, Pencil, Trash2, Wrench } from "lucide-react"

const CATEGORIES = ["HVAC", "Electrical", "Plumbing", "Machinery", "Vehicles", "IT & Office", "Kitchen", "Safety", "Other"]
const STATUSES = ["operational", "maintenance", "down", "retired"] as const

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  operational: { label: "Operational", tone: "success" },
  maintenance: { label: "In Maintenance", tone: "warning" },
  down: { label: "Down", tone: "danger" },
  retired: { label: "Retired", tone: "neutral" },
}

export interface EquipmentItem {
  id: string
  name: string
  assetTag: string
  category: string
  status: string
  location: string
  manufacturer: string
  model: string
  serialNumber: string
  purchaseDate?: string
  purchaseCost?: number
  notes: string
}

const EMPTY_FORM = {
  name: "",
  assetTag: "",
  category: "Other",
  status: "operational",
  location: "",
  manufacturer: "",
  model: "",
  serialNumber: "",
  notes: "",
}

export default function EquipmentPage() {
  const { user } = useAuth()
  const canWrite = user && ["super_admin", "org_admin", "maintenance_manager"].includes(user.role)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (search) p.set("search", search)
    if (statusFilter) p.set("status", statusFilter)
    const qs = p.toString()
    return `/equipment${qs ? `?${qs}` : ""}`
  }, [search, statusFilter])
  const { data: items, isLoading, mutate } = useApi<EquipmentItem[]>(query)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<EquipmentItem | null>(null)
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError(null)
    setModalOpen(true)
  }

  function openEdit(item: EquipmentItem) {
    setEditing(item)
    setForm({
      name: item.name,
      assetTag: item.assetTag,
      category: item.category,
      status: item.status,
      location: item.location,
      manufacturer: item.manufacturer,
      model: item.model,
      serialNumber: item.serialNumber,
      notes: item.notes,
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
        await api.patch(`/equipment/${editing.id}`, form)
      } else {
        await api.post("/equipment", form)
      }
      setModalOpen(false)
      mutate()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item: EquipmentItem) {
    if (!window.confirm(`Delete "${item.name}" (${item.assetTag})? This cannot be undone.`)) return
    try {
      await api.delete(`/equipment/${item.id}`)
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Equipment"
        subtitle="Your asset registry — track every machine, system, and tool."
        action={
          canWrite ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Add equipment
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
            placeholder="Search name, tag, location..."
            className="pl-9"
            aria-label="Search equipment"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44" aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Loading equipment...</p>
        ) : !items?.length ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Wrench className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No equipment yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {canWrite ? "Add your first asset to start tracking maintenance." : "Assets added by your team will appear here."}
            </p>
            {canWrite && (
              <Button onClick={openCreate} size="sm" className="mt-1">
                <Plus className="size-4" /> Add equipment
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Asset</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canWrite && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{item.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{item.assetTag}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.location || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_META[item.status]?.tone ?? "neutral"}>{STATUS_META[item.status]?.label ?? item.status}</Badge>
                    </td>
                    {canWrite && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(item)} aria-label={`Delete ${item.name}`}>
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    )}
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
        title={editing ? "Edit equipment" : "Add equipment"}
        description={editing ? `Updating ${editing.assetTag}` : "Register a new asset in your organization."}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Name" htmlFor="eq-name">
              <Input id="eq-name" value={form.name} onChange={set("name")} required placeholder="Rooftop AC Unit 1" />
            </FormField>
            <FormField label="Asset tag" htmlFor="eq-tag">
              <Input id="eq-tag" value={form.assetTag} onChange={set("assetTag")} required placeholder="AC-001" />
            </FormField>
            <FormField label="Category" htmlFor="eq-cat">
              <Select id="eq-cat" value={form.category} onChange={set("category")}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Status" htmlFor="eq-status">
              <Select id="eq-status" value={form.status} onChange={set("status")}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Location" htmlFor="eq-loc">
              <Input id="eq-loc" value={form.location} onChange={set("location")} placeholder="Building A — Roof" />
            </FormField>
            <FormField label="Manufacturer" htmlFor="eq-mfr">
              <Input id="eq-mfr" value={form.manufacturer} onChange={set("manufacturer")} placeholder="Carrier" />
            </FormField>
            <FormField label="Model" htmlFor="eq-model">
              <Input id="eq-model" value={form.model} onChange={set("model")} placeholder="50TC-08" />
            </FormField>
            <FormField label="Serial number" htmlFor="eq-serial">
              <Input id="eq-serial" value={form.serialNumber} onChange={set("serialNumber")} placeholder="SN-48291" />
            </FormField>
          </div>
          <FormField label="Notes" htmlFor="eq-notes">
            <Textarea id="eq-notes" value={form.notes} onChange={set("notes")} placeholder="Optional notes..." />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add equipment"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
