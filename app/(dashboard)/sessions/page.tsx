import { Metadata } from "next"
import { SessionsView } from "./components/sessions-view"

export const metadata: Metadata = {
  title: "Active Sessions",
  description: "View active network sessions",
}

export default async function SessionsPage() {
  return <SessionsView />
}
