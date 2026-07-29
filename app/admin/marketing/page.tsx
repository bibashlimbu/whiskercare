import { Suspense } from "react"

import { getOptedInRecipientCount, getSendHistory } from "@/actions/promotional-email"
import { MarketingWorkspace } from "@/components/admin/marketing/marketing-workspace"

async function MarketingContent() {
  const [countResult, historyResult] = await Promise.all([
    getOptedInRecipientCount(),
    getSendHistory(),
  ])

  return (
    <MarketingWorkspace
      initialRecipientCount={countResult.count}
      initialHistory={historyResult.data}
    />
  )
}

export default function MarketingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-muted-foreground">Loading...</div>}>
      <MarketingContent />
    </Suspense>
  )
}
