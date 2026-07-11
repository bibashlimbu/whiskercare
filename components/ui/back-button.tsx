"use client"

import { ArrowLeftIcon } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type BackButtonProps = {
  href?: string
  className?: string
}

export function BackButton({ href, className }: BackButtonProps) {
  const router = useRouter()

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => (href ? router.push(href) : router.back())}
      className={cn("gap-1.5 cursor-pointer", className)}
    >
      <ArrowLeftIcon data-icon="inline-start" />
    </Button>
  )
}
