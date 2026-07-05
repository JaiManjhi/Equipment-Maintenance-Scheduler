"use client"

import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { FormField } from "@/components/shared/form-field"
import { getApiErrorMessage } from "@/services/api"
import { cn } from "@/lib/utils"
import { ArrowRight, ArrowLeft, Eye, EyeOff, Check } from "lucide-react"

const BUSINESS_TYPES = [
  { value: "restaurant", label: "Restaurant" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "healthcare", label: "Healthcare" },
  { value: "hospitality", label: "Hospitality" },
  { value: "retail", label: "Retail" },
  { value: "logistics", label: "Logistics" },
  { value: "education", label: "Education" },
  { value: "construction", label: "Construction" },
  { value: "facilities", label: "Facilities Management" },
  { value: "other", label: "Other" },
]

const INDUSTRIES = [
  "Food & Beverage",
  "Manufacturing",
  "Healthcare",
  "Hospitality",
  "Retail",
  "Logistics & Transport",
  "Education",
  "Construction",
  "Real Estate & Facilities",
  "Energy & Utilities",
  "Technology",
  "Other",
]

const EMPLOYEE_RANGES = ["1-10", "11-50", "51-200", "201-500", "500+"]

const STEPS = [
  { id: 1, name: "Your account" },
  { id: 2, name: "Company details" },
]

const PASSWORD_RULES = [
  { test: (p: string) => p.length >= 8, label: "At least 8 characters" },
  { test: (p: string) => /[a-z]/.test(p), label: "One lowercase letter" },
  { test: (p: string) => /[A-Z]/.test(p), label: "One uppercase letter" },
  { test: (p: string) => /\d/.test(p), label: "One number" },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    companyName: "",
    businessType: "manufacturing",
    industry: "Manufacturing",
    employeeRange: "11-50",
  })

  function update(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  const passwordValid = PASSWORD_RULES.every((r) => r.test(form.password))
  const step1Valid = form.firstName.trim() && form.lastName.trim() && form.email.trim() && passwordValid

  function handleNext(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!step1Valid) {
      setError("Please complete all fields and meet the password requirements.")
      return
    }
    setStep(2)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (form.companyName.trim().length < 2) {
      setError("Please enter your company name.")
      return
    }
    setLoading(true)
    try {
      await register({
        companyName: form.companyName.trim(),
        businessType: form.businessType,
        industry: form.industry,
        employeeRange: form.employeeRange,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        currency: "USD",
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      navigate("/dashboard", { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground text-balance">Create your workspace</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Set up your company&apos;s maintenance hub in under a minute.
        </p>
      </div>

      {/* Step indicator */}
      <nav aria-label="Registration progress" className="flex items-center gap-3">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-medium transition-colors",
                  step >= s.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {step > s.id ? <Check className="size-3.5" /> : s.id}
              </span>
              <span className={cn("text-sm font-medium", step >= s.id ? "text-foreground" : "text-muted-foreground")}>
                {s.name}
              </span>
            </div>
            {i < STEPS.length - 1 && <div className="h-px w-8 bg-border" aria-hidden="true" />}
          </div>
        ))}
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleNext} className="flex flex-col gap-5" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField label="First name" htmlFor="firstName">
              <Input
                id="firstName"
                autoComplete="given-name"
                placeholder="Jane"
                value={form.firstName}
                onChange={(e) => update("firstName", e.target.value)}
                required
              />
            </FormField>
            <FormField label="Last name" htmlFor="lastName">
              <Input
                id="lastName"
                autoComplete="family-name"
                placeholder="Doe"
                value={form.lastName}
                onChange={(e) => update("lastName", e.target.value)}
                required
              />
            </FormField>
          </div>

          <FormField label="Work email" htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              required
            />
          </FormField>

          <FormField label="Password" htmlFor="password">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </FormField>

          {form.password.length > 0 && (
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label="Password requirements">
              {PASSWORD_RULES.map((rule) => {
                const passed = rule.test(form.password)
                return (
                  <li
                    key={rule.label}
                    className={cn(
                      "flex items-center gap-2 text-xs",
                      passed ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <Check className={cn("size-3.5", passed ? "opacity-100" : "opacity-30")} />
                    {rule.label}
                  </li>
                )
              })}
            </ul>
          )}

          <Button type="submit" size="lg" className="mt-2 w-full">
            Continue
            <ArrowRight className="size-4" />
          </Button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <FormField label="Company name" htmlFor="companyName">
            <Input
              id="companyName"
              autoComplete="organization"
              placeholder="Acme Manufacturing Co."
              value={form.companyName}
              onChange={(e) => update("companyName", e.target.value)}
              required
            />
          </FormField>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField label="Business type" htmlFor="businessType">
              <Select
                id="businessType"
                value={form.businessType}
                onChange={(e) => update("businessType", e.target.value)}
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.value} value={bt.value}>
                    {bt.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Industry" htmlFor="industry">
              <Select id="industry" value={form.industry} onChange={(e) => update("industry", e.target.value)}>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField label="Company size" htmlFor="employeeRange">
            <Select
              id="employeeRange"
              value={form.employeeRange}
              onChange={(e) => update("employeeRange", e.target.value)}
            >
              {EMPLOYEE_RANGES.map((size) => (
                <option key={size} value={size}>
                  {size} employees
                </option>
              ))}
            </Select>
          </FormField>

          <div className="mt-2 flex gap-3">
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} disabled={loading}>
              <ArrowLeft className="size-4" />
              Back
            </Button>
            <Button type="submit" size="lg" disabled={loading} className="flex-1">
              {loading ? "Creating workspace..." : "Create workspace"}
            </Button>
          </div>
        </form>
      )}

      <p className="text-sm text-muted-foreground text-center">
        {"Already have an account? "}
        <Link to="/login" className="font-medium text-primary hover:underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  )
}
