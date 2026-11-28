"use client"

import { ArrowRight, Router, TriangleAlert, Wifi } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useT } from "@/providers/locale-provider"
import type { RouterSync } from "@/types/customers"

export type RouterChange = {
  field: RouterSync["changed"][number]
  from: string
  /** Left out for the password: it is never shown here. */
  to?: string
}

type Props = {
  name: string
  changes: RouterChange[]
  /** Whether the customer is enabled, so a live connection can be dropped. */
  active: boolean
  loading: boolean
  onConfirm: () => void
  onClose: () => void
}

/** Shows exactly what an edit will change on the router, and what the customer will notice. */
export function RouterSyncDialog(props: Props) {
  const { t } = useT()
  const credentials = props.changes.some((c) => c.field !== "profile")
  const note = credentials
    ? t("router.noteCredentials")
    : t(props.active ? "router.noteReconnect" : "router.noteNextConnect")

  return (
    <Dialog open onOpenChange={(open) => !open && !props.loading && props.onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center sm:items-start">
          <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-primary/10 text-foreground">
            <Router className="size-5" />
          </div>
          <DialogTitle>{t("router.confirmTitle")}</DialogTitle>
          <DialogDescription>
            {t("router.confirmSub", { name: props.name })}
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-y rounded-xl border">
          {props.changes.map((c) => (
            <li key={c.field} className="px-4 py-3">
              <div className="text-muted-foreground text-xs">
                {t(`router.field.${c.field}`)}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                {c.to === undefined ? (
                  <span className="font-semibold">{t("router.newPassword")} ••••••</span>
                ) : (
                  <>
                    <span className="break-all text-muted-foreground line-through">
                      {c.from || "—"}
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="break-all font-semibold">{c.to}</span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div
          className={cn(
            "flex gap-2.5 rounded-xl border p-3 text-sm",
            credentials
              ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              : "bg-muted/50 text-muted-foreground",
          )}
        >
          {credentials ? (
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          ) : (
            <Wifi className="mt-0.5 size-4 shrink-0" />
          )}
          <p>{note}</p>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={props.loading} onClick={props.onClose}>
            {t("common.cancel")}
          </Button>
          <Button loading={props.loading} onClick={props.onConfirm}>
            {t("router.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
