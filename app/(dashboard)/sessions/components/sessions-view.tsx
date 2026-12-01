"use client"

import { useState } from "react"
import { SegmentedTabs } from "@/components/segmented-tabs"
import { useMyOrganization } from "@/hooks/rq/use-saas-query"
import { useT } from "@/providers/locale-provider"
import { OfflineCustomers } from "./offline-customers"
import { SessionsTable } from "./sessions-table"

type View = "online" | "offline"

export function SessionsView() {
  const { t } = useT()
  const [view, setView] = useState<View>("online")
  const { data: organization } = useMyOrganization()

  return (
    <div className="space-y-4">
      {organization?.router_configured && (
        <SegmentedTabs
          value={view}
          onChange={setView}
          tabs={[
            { value: "online", label: t("sessions.online") },
            { value: "offline", label: t("sessions.offline") },
          ]}
        />
      )}
      {view === "offline" ? <OfflineCustomers /> : <SessionsTable />}
    </div>
  )
}
