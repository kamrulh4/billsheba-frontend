import { SectionTabs } from "@/components/section-tabs"

/** General settings and the users sit under one menu entry; the tabs sit on top of each. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionTabs />
      {children}
    </>
  )
}
