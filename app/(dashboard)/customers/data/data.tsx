// import { CircleOff, } from "lucide-react";

import {
  AnchorIcon,
  BadgeCheckIcon,
  BadgeXIcon,
  DollarSign,
  Gavel,
  Lock,
  LockOpen,
  Megaphone,
  NetworkIcon,
  WifiIcon,
  WifiOffIcon,
  WorkflowIcon,
} from "lucide-react"

export const connectionType = [
  {
    value: "PPPoE",
    label: "PPPoE",
    icon: NetworkIcon,
  },
  {
    value: "DHCP",
    label: "DHCP",
    icon: WorkflowIcon,
  },
  {
    value: "STATIC",
    label: "STATIC",
    icon: AnchorIcon,
  },
]

export const customerStatus = [
  {
    label: "Active",
    value: "true",
    icon: BadgeCheckIcon,
  },
  {
    label: "Inactive",
    value: "false",
    icon: BadgeXIcon,
  },
]

// export const customerPaymentType = [
//   {
//     label: "Free",
//     value: true,
//     icon: Lock,
//   },
//   {
//     label: "Paid",
//     value: false,
//     icon: LockOpen,
//   },
// ]

export const packages = []

export const presenceOptions = [
  { label: "Online", value: "online", icon: WifiIcon },
  { label: "Offline", value: "offline", icon: WifiOffIcon },
]

/** Filter choices for the Package dropdown: the packages the loaded customers actually use. */
export function packageOptions(
  rows: { original: { package?: { id: number; name: string } | null } }[],
) {
  const seen = new Map<string, string>()
  for (const { original } of rows) {
    const pkg = original.package
    seen.set(String(pkg?.id ?? "none"), pkg?.name ?? "Not Assigned")
  }
  return [...seen]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
}
