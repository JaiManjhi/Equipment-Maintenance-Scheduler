"use client"

import { useEffect, useState, type FormEvent } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useApi } from "@/hooks/use-api"
import { api, getApiErrorMessage } from "@/services/api"
import { useAuth } from "@/contexts/AuthContext"

interface OrgDetails {
  id: string
  name: string
  industry?: string
  businessType?: string
  employeeRange?: string
  timezone: string
  currency: string
  slug: string
  status: string
}

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
]
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AUD", "CAD", "SGD", "JPY"]
const EMPLOYEE_RANGES = ["1-10", "11-50", "51-200", "201-500", "500+"]

export default function SettingsPage() {
  const { user } = useAuth()
  const isAdmin = user && ["super_admin", "org_admin"].includes(user.role)
  const { data: org, mutate } = useApi<OrgDetails>("/organization")

  const [form, setForm] = useState({ name: "", timezone: "UTC", currency: "USD", employeeRange: "1-10" })
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (org) {
      setForm({
        name: org.name,
        timezone: org.timezone || "UTC",
        currency: org.currency || "USD",
        employeeRange: org.employeeRange || "1-10",
      })
    }
  }, [org])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await api.patch("/organization", form)
      mutate()
      setMessage({ type: "success", text: "Workspace settings saved." })
    } catch (err) {
      setMessage({ type: "error", text: getApiErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div>
      <PageHeader title="Settings" subtitle="Workspace configuration and account details." />

      <div className="grid max-w-3xl grid-cols-1 gap-6">
        <section className="rounded-xl border border-border bg-card p-6 shadow-card">
          <h2 className="text-sm font-semibold text-card-foreground">Workspace</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin ? "Update your organization profile." : "Only organization admins can edit these settings."}
          </p>
          <form onSubmit={handleSave} className="mt-5 flex flex-col gap-4">
            {message && (
              <p
                role="alert"
                className={
                  message.type === "success"
                    ? "rounded-lg bg-success/10 px-3 py-2 text-sm font-medium text-success"
                    : "rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
                }
              >
                {message.text}
              </p>
            )}
            <FormField label="Company name" htmlFor="org-name">
              <Input id="org-name" value={form.name} onChange={set("name")} disabled={!isAdmin} required />
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Timezone" htmlFor="org-tz">
                <Select id="org-tz" value={form.timezone} onChange={set("timezone")} disabled={!isAdmin}>
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Currency" htmlFor="org-cur">
                <Select id="org-cur" value={form.currency} onChange={set("currency")} disabled={!isAdmin}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Company size" htmlFor="org-size">
                <Select id="org-size" value={form.employeeRange} onChange={set("employeeRange")} disabled={!isAdmin}>
                  {EMPLOYEE_RANGES.map((r) => (
                    <option key={r} value={r}>
                      {r} employees
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            {isAdmin && (
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            )}
          </form>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 shadow-card">
          <h2 className="text-sm font-semibold text-card-foreground">Your account</h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-4 sm:flex-col sm:justify-start">
              <dt className="text-muted-foreground">Name</dt>
              <dd className="font-medium text-foreground">
                {user?.firstName} {user?.lastName}
              </dd>
            </div>
            <div className="flex justify-between gap-4 sm:flex-col sm:justify-start">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium text-foreground">{user?.email}</dd>
            </div>
            <div className="flex justify-between gap-4 sm:flex-col sm:justify-start">
              <dt className="text-muted-foreground">Workspace ID</dt>
              <dd className="font-mono text-xs text-foreground">{org?.slug ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-4 sm:flex-col sm:justify-start">
              <dt className="text-muted-foreground">Plan status</dt>
              <dd className="font-medium capitalize text-foreground">{org?.status ?? "—"}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}
