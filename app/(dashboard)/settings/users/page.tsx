import { redirect } from "next/navigation"

// Users is a tab of Settings now; keep this address working.
export default function UsersPage() {
  redirect("/settings?tab=users")
}
