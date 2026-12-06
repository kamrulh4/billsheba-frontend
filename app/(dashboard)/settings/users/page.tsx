import { Metadata } from "next"
import { SettingsTabBar } from "../components/settings-tabs"
import { UsersTable } from "./components/users-table"

export const metadata: Metadata = {
  title: "Users",
  description: "Manage your users",
}

export default async function UsersPage() {
  return (
    <>
      <SettingsTabBar />
      <UsersTable />
    </>
  )
}
