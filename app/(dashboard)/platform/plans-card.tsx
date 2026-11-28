"use client"

import { useQuery } from "@tanstack/react-query"
import { Pencil } from "lucide-react"
import { type FormEvent, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { plansOptions, useUpdatePlan } from "@/hooks/rq/use-saas-query"
import type { Plan } from "@/types/saas"

const count = (v: number) => v.toLocaleString("en-US")

export function PlansCard() {
  const plans = useQuery({ ...plansOptions(), staleTime: 0 })
  const [editing, setEditing] = useState<Plan | null>(null)
  // the plans on sale first, hidden ones after (each group stays cheapest first)
  const sorted = [...(plans.data ?? [])].sort(
    (a, b) => Number(b.is_public) - Number(a.is_public),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Plans & pricing</CardTitle>
      </CardHeader>
      <CardContent>
        {!plans.data ? (
          <Skeleton className="h-36 w-full" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {sorted.map((p) => (
              <div key={p.uid} className="rounded-xl border p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium">
                    {p.name}
                    {!p.is_public && <Badge variant="outline">Hidden</Badge>}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${p.name}`}
                    onClick={() => setEditing(p)}
                  >
                    <Pencil /> Edit
                  </Button>
                </div>
                <div className="mt-1">
                  <span className="font-bold text-2xl tabular-nums">
                    {Number(p.price) > 0 ? `৳${count(Number(p.price))}` : "Not set"}
                  </span>
                  {Number(p.price) > 0 && (
                    <span className="text-muted-foreground text-sm"> / month</span>
                  )}
                </div>
                <dl className="mt-3 space-y-1 text-sm">
                  <Row label="Customers" value={count(p.max_customers)} />
                  <Row label="Staff accounts" value={count(p.max_users)} />
                  <Row
                    label="SMS per month"
                    value={p.sms_feature ? count(p.sms_monthly_quota) : "Off"}
                  />
                </dl>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {editing && <EditPlanDialog plan={editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}

const fields = [
  { key: "price", label: "Price per month (৳)", min: 0 },
  { key: "max_customers", label: "Customer limit", min: 1 },
  { key: "max_users", label: "Staff accounts", min: 1 },
  { key: "sms_monthly_quota", label: "SMS per month", min: 0 },
] as const

function EditPlanDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const update = useUpdatePlan()
  const [values, setValues] = useState({
    price: String(Number(plan.price)),
    max_customers: String(plan.max_customers),
    max_users: String(plan.max_users),
    sms_monthly_quota: String(plan.sms_monthly_quota),
  })
  const [isPublic, setIsPublic] = useState(plan.is_public)

  function save(e: FormEvent) {
    e.preventDefault()
    update.mutate(
      {
        uid: plan.uid,
        data: {
          price: values.price,
          max_customers: Number(values.max_customers),
          max_users: Number(values.max_users),
          sms_monthly_quota: Number(values.sms_monthly_quota),
          is_public: isPublic,
        },
      },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {plan.name}</DialogTitle>
          <DialogDescription>
            New limits apply to ISPs on this plan right away (an ISP with its own custom
            limit keeps it). A new price applies from their next renewal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`plan-${f.key}`}>{f.label}</Label>
                <Input
                  id={`plan-${f.key}`}
                  type="number"
                  inputMode="numeric"
                  min={f.min}
                  step={1}
                  required
                  value={values[f.key]}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="plan-public"
              checked={isPublic}
              onCheckedChange={(v) => setIsPublic(v === true)}
            />
            <Label htmlFor="plan-public">Show on the pricing page</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
