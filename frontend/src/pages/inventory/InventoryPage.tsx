"use client"

import { useMemo, useState, type FormEvent } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Modal } from "@/components/ui/modal"
import { Badge } from "@/components/ui/badge"
import { useApi } from "@/hooks/use-api"
import { api, getApiErrorMessage } from "@/services/api"
import { useAuth } from "@/contexts/AuthContext"
import { Plus, Search, Pencil, Trash2, Package, Minus } from "lucide-react"

const CATEGORIES = ["Spare Parts", "Filters", "Lubricants", "Electrical", "Plumbing", "Tools", "Consumables", "Safety", "Other"]

interface InventoryItem {
  id: string
  name: string
  sku: string
  category: string
  quantity: number
  minQuantity: number
  unitCost: number
  location: string
  supplier: string
}

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "Other",
  quantity: "0",
  minQuantity: "0",
  unitCost: "0",
  location: "",
  supplier: "",
}

export default function InventoryPage() {
  const { user } = useAuth()
  const canWrite = user && ["super_admin", "org_admin", "maintenance_manager", "inventory_manager"].includes(user.role)
  const [search, setSearch] = useState("")
  const [lowOnly, setLowOnly] = useState(false)
  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (search) p.set("search", search)
    if (lowOnly) p.set("lowStock", "true")
    const qs = p.toString()
    return `/inventory${qs ? `?${qs}` : ""}`
  }, [search, lowOnly])
  const { data: items, isLoading, mutate } = useApi<InventoryItem[]>(query)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<InventoryItem | null>(null)
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError(null)
    setModalOpen(true)
  }

  function openEdit(item: InventoryItem) {
    setEditing(item)
    setForm({
      name: item.name,
      sku: item.sku,
      category: item.category,
      quantity: String(item.quantity),
      minQuantity: String(item.minQuantity),
      unitCost: String(item.unitCost),
      location: item.location,
      supplier: item.supplier,
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      ...form,
      quantity: Number(form.quantity),
      minQuantity: Number(form.minQuantity),
      unitCost: Number(form.unitCost),
    }
    try {
      if (editing) {
        await api.patch(`/inventory/${editing.id}`, payload)
      } else {
        await api.post("/inventory", payload)
      }
      setModalOpen(false)
      mutate()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function adjustQty(item: InventoryItem, delta: number) {
    const next = Math.max(0, item.quantity + delta)
    try {
      await api.patch(`/inventory/${item.id}`, { quantity: next })
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  async function handleDelete(item: InventoryItem) {
    if (!window.confirm(`Delete "${item.name}" (${item.sku})?`)) return
    try {
      await api.delete(`/inventory/${item.id}`)
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Spare parts and supplies with low-stock alerts."
        action={
          canWrite ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> Add item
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
            placeholder="Search name, SKU, supplier..."
            className="pl-9"
            aria-label="Search inventory"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="size-4 rounded border-border accent-primary"
          />
          Low stock only
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Loading inventory...</p>
        ) : !items?.length ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Package className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No inventory items</p>
            <p className="max-w-sm text-sm text-muted-foreground">Track spare parts and get alerted before you run out.</p>
            {canWrite && (
              <Button onClick={openCreate} size="sm" className="mt-1">
                <Plus className="size-4" /> Add item
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Unit cost</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  {canWrite && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const low = item.quantity <= item.minQuantity
                  return (
                    <tr key={item.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{item.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {canWrite && (
                            <Button variant="outline" size="icon" className="size-6" onClick={() => adjustQty(item, -1)} aria-label={`Decrease ${item.name}`}>
                              <Minus className="size-3" />
                            </Button>
                          )}
                          <span className="min-w-8 text-center font-medium tabular-nums text-foreground">{item.quantity}</span>
                          {canWrite && (
                            <Button variant="outline" size="icon" className="size-6" onClick={() => adjustQty(item, 1)} aria-label={`Increase ${item.name}`}>
                              <Plus className="size-3" />
                            </Button>
                          )}
                          {low && <Badge tone="danger">Low</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">${item.unitCost.toFixed(2)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.location || "—"}</td>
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
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit item" : "Add inventory item"}
        description={editing ? `Updating ${editing.sku}` : "Add a part or supply to your stockroom."}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Name" htmlFor="inv-name">
              <Input id="inv-name" value={form.name} onChange={set("name")} required placeholder="HVAC Filter 20x20" />
            </FormField>
            <FormField label="SKU" htmlFor="inv-sku">
              <Input id="inv-sku" value={form.sku} onChange={set("sku")} required placeholder="FLT-2020" />
            </FormField>
            <FormField label="Category" htmlFor="inv-cat">
              <Select id="inv-cat" value={form.category} onChange={set("category")}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Unit cost ($)" htmlFor="inv-cost">
              <Input id="inv-cost" type="number" min="0" step="0.01" value={form.unitCost} onChange={set("unitCost")} />
            </FormField>
            <FormField label="Quantity" htmlFor="inv-qty">
              <Input id="inv-qty" type="number" min="0" value={form.quantity} onChange={set("quantity")} />
            </FormField>
            <FormField label="Min quantity (alert)" htmlFor="inv-min" hint="Alert when stock falls to this level">
              <Input id="inv-min" type="number" min="0" value={form.minQuantity} onChange={set("minQuantity")} />
            </FormField>
            <FormField label="Location" htmlFor="inv-loc">
              <Input id="inv-loc" value={form.location} onChange={set("location")} placeholder="Stockroom B, Shelf 3" />
            </FormField>
            <FormField label="Supplier" htmlFor="inv-sup">
              <Input id="inv-sup" value={form.supplier} onChange={set("supplier")} placeholder="Grainger" />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add item"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
