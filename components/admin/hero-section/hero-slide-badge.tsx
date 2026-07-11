import { Badge } from "@/components/ui/badge"
import type { HeroSlideStatus } from "@/types"

const statusClassNames: Record<HeroSlideStatus, string> = {
  published: "border-transparent bg-primary/10 text-primary",
  draft: "border-transparent bg-muted text-muted-foreground",
  scheduled: "border-transparent bg-secondary text-secondary-foreground",
}

export function HeroSlideBadge({ status }: { status: HeroSlideStatus }) {
  return (
    <Badge variant="outline" className={statusClassNames[status]}>
      {status}
    </Badge>
  )
}
