"use client"

import { useState, type FormEvent } from "react"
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
import { ROLE_LABELS, type Role, type User } from "@/types"
import { Plus, Trash2, UserRound } from "lucide-react"

const ASSIGNABLE_ROLES: Role[] = ["org_admin", "maintenance_manager", "technician", "inventory_manager", "auditor"]

const EMPTY_FORM = { firstName: "", lastName: "", email: "", password: "", role: "technician", jobTitle: "" }

export default function TeamPage() {
  const { user: me } = useAuth()
  const isAdmin = me && ["super_admin", "org_admin"].includes(me.role)
  const { data: members, isLoading, mutate } = useApi<User[]>("/team")

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleInvite(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await api.post("/team", form)
      setModalOpen(false)
      setForm(EMPTY_FORM)
      mutate()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function changeRole(member: User, role: string) {
    try {
      await api.patch(`/team/${member.id}`, { role })
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  async function toggleStatus(member: User) {
    const next = member.status === "suspended" ? "active" : "suspended"
    if (!window.confirm(`${next === "suspended" ? "Suspend" : "Reactivate"} ${member.firstName} ${member.lastName}?`)) return
    try {
      await api.patch(`/team/${member.id}`, { status: next })
      mutate()
    } catch (err) {
      window.alert(getApiErrorMessage(err))
    }
  }

  async function removeMember(member: User) {
    if (!window.confirm(`Permanently remove ${member.firstName} ${member.lastName}? This cannot be undone.`)) return
    try {
      await api.delete(`/team/${member.id}`)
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
        title="Team"
        subtitle="Manage members, roles, and access."
        action={
          isAdmin ? (
            <Button onClick={() => { setForm(EMPTY_FORM); setError(null); setModalOpen(true) }}>
              <Plus className="size-4" /> Add member
            </Button>
          ) : undefined
        }
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Loading team...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {members?.map((member) => {
                  const isSelf = member.id === me?.id
                  return (
                    <tr key={member.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 items-center justify-center rounded-full bg-primary/10">
                            <UserRound className="size-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">
                              {member.firstName} {member.lastName}
                              {isSelf && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                            </p>
                            <p className="text-xs text-muted-foreground">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isAdmin && !isSelf ? (
                          <Select
                            value={member.role}
                            onChange={(e) => changeRole(member, e.target.value)}
                            className="h-8 w-48 text-xs"
                            aria-label={`Role for ${member.firstName}`}
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <span className="text-muted-foreground">{ROLE_LABELS[member.role]}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={member.status === "active" ? "success" : member.status === "suspended" ? "danger" : "warning"}>
                          {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {!isSelf && (
                            <div className="flex justify-end gap-1">
                              <Button variant="outline" size="sm" onClick={() => toggleStatus(member)}>
                                {member.status === "suspended" ? "Reactivate" : "Suspend"}
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => removeMember(member)} aria-label={`Remove ${member.firstName}`}>
                                <Trash2 className="size-4 text-destructive" />
                              </Button>
                            </div>
                          )}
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
        title="Add team member"
        description="Creates an account they can sign in with immediately."
      >
        <form onSubmit={handleInvite} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="First name" htmlFor="tm-first">
              <Input id="tm-first" value={form.firstName} onChange={set("firstName")} required />
            </FormField>
            <FormField label="Last name" htmlFor="tm-last">
              <Input id="tm-last" value={form.lastName} onChange={set("lastName")} required />
            </FormField>
          </div>
          <FormField label="Email" htmlFor="tm-email">
            <Input id="tm-email" type="email" value={form.email} onChange={set("email")} required />
          </FormField>
          <FormField label="Temporary password" htmlFor="tm-pass" hint="Min 8 characters, requires uppercase, lowercase, and a number">
            <Input id="tm-pass" type="text" value={form.password} onChange={set("password")} required minLength={8} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}" title="At least 8 characters with uppercase, lowercase, and a number" />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Role" htmlFor="tm-role">
              <Select id="tm-role" value={form.role} onChange={set("role")}>
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Job title" htmlFor="tm-job">
              <Input id="tm-job" value={form.jobTitle} onChange={set("jobTitle")} placeholder="HVAC Technician" />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Add member"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
