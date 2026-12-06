import { SectionTabs } from "@/components/section-tabs"

/** Collections, expenses and reports share one menu entry; the tabs sit on top of each. */
export default function AccountsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionTabs />
      {children}
    </>
  )
}
