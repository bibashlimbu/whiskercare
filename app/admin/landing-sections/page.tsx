import { Suspense } from "react"
import { LandingSectionsWorkspace } from "@/components/admin/landing-sections/landing-sections-workspace"
import { getLandingSections } from "@/db/query/landing-sections"

async function LandingSectionsContent() {
  const sections = await getLandingSections()

  return <LandingSectionsWorkspace sections={sections} />
}

export default function LandingSectionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <LandingSectionsContent />
    </Suspense>
  )
}
