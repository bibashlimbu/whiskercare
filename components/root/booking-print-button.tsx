"use client"

import { PrinterIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

export function BookingPrintButton() {
  return (
    <Button variant="outline" onClick={() => window.print()} className="gap-2">
      <PrinterIcon className="size-4" />
      Print
    </Button>
  )
}
