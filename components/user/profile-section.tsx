"use client"

import { UserIcon, KeyRoundIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ProfileForm } from "@/components/user/profile-form"
import { ChangePasswordForm } from "@/components/user/change-password-form"

export function ProfileSection() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardContent>
          <div className="flex items-center gap-2 mb-4">
            <UserIcon className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">
              Profile Information
            </h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Update your account name and email address.
          </p>
          <ProfileForm />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="flex items-center gap-2 mb-4">
            <KeyRoundIcon className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">
              Change Password
            </h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Ensure your account uses a strong, unique password.
          </p>
          <Separator className="mb-4" />
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  )
}
