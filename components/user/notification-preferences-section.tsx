"use client"

import { useState, useTransition } from "react"
import { BellIcon } from "lucide-react"
import { toast } from "sonner"

import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { updateUserPreferences } from "@/actions/user-preferences"

type Props = {
  initialOptIn: boolean
}

export function NotificationPreferencesSection({ initialOptIn: _initialOptIn }: Props) {
  const [optIn, setOptIn] = useState(_initialOptIn)
  const [isPending, startTransition] = useTransition()

  function handleToggle(checked: boolean) {
    setOptIn(checked)
    startTransition(async () => {
      const result = await updateUserPreferences({ promotionalEmailsOptIn: checked })
      if (result.success) {
        toast.success(checked ? "Promotional emails enabled" : "Promotional emails disabled")
      } else {
        toast.error(result.message || "Failed to save preference")
        setOptIn(!checked)
      }
    })
  }

  return (
    <Card>
      <CardContent>
        <div className="flex items-center gap-2 mb-4">
          <BellIcon className="size-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">
            Notification Preferences
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          Choose what email communications you&apos;d like to receive. You&apos;ll always
          receive order confirmations, booking updates, and account-related emails
          regardless of these settings.
        </p>

        <div className="flex items-center justify-between rounded-lg border border-border p-4">
          <div className="space-y-0.5">
            <Label htmlFor="promotional-emails" className="text-sm font-medium text-foreground">
              Promotional emails and offers
            </Label>
            <p className="text-xs text-muted-foreground">
              Receive occasional emails about sales, new products, and offers. Your order
              and booking notifications are never affected by this setting.
            </p>
          </div>
          <Switch
            id="promotional-emails"
            checked={optIn}
            onCheckedChange={handleToggle}
            disabled={isPending}
          />
        </div>
      </CardContent>
    </Card>
  )
}
