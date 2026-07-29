"use client"

import { useState } from "react"
import { Trash2Icon, AlertTriangleIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

type Props = {
  hasPassword: boolean
}

const CONFIRM_WORD = "DELETE"

export function DeleteAccountDialog({ hasPassword }: Props) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [error, setError] = useState("")
  const [isPending, setIsPending] = useState(false)

  async function handleDelete() {
    setError("")
    setIsPending(true)

    const result = await authClient.deleteUser(
      hasPassword ? { password } : undefined
    )

    if (result.error) {
      const msg =
        result.error.message?.toLowerCase().includes("invalid password")
          ? "Incorrect password. Please try again."
          : result.error.message || "Something went wrong."
      setError(msg)
      setIsPending(false)
      return
    }

    toast.success("Account deleted successfully")
    window.location.href = "/account-deleted"
  }

  function handleOpenChange(newOpen: boolean) {
    if (!newOpen) {
      setPassword("")
      setConfirmText("")
      setError("")
    }
    setOpen(newOpen)
  }

  const canSubmit = hasPassword ? password.length > 0 : confirmText === CONFIRM_WORD

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive" className="w-full sm:w-auto">
          <Trash2Icon className="size-4 mr-1.5" />
          Delete Account
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangleIcon className="size-5 text-destructive" />
            Delete Your Account
          </DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-3 text-left">
              <p className="text-sm font-medium text-foreground">
                This action is permanent and cannot be undone.
              </p>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  The following will be <span className="text-destructive">permanently deleted</span>:
                </p>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-0.5">
                  <li>Saved addresses, cart contents, and wishlist</li>
                  <li>Recently viewed products</li>
                  <li>Notification preferences</li>
                </ul>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  The following will be <span className="text-foreground">preserved</span> (no longer linked to your account):
                </p>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-0.5">
                  <li>Order history &mdash; items, amounts, shipping address</li>
                  <li>Booking history &mdash; service, date, provider</li>
                  <li>Reviews you wrote &mdash; displayed with the name you had at the time of writing</li>
                </ul>
              </div>

              <Separator />

              {hasPassword ? (
                <div className="space-y-2">
                  <Label htmlFor="delete-password" className="text-sm text-foreground">
                    Enter your current password to confirm
                  </Label>
                  <div className="relative">
                    <Input
                      id="delete-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Current password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (error) setError("")
                      }}
                      disabled={isPending}
                      autoComplete="current-password"
                      className="pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                    </button>
                  </div>
                  {error && (
                    <p className="text-sm text-destructive">{error}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Since you signed in with a social account, type <span className="font-mono font-semibold text-foreground">{CONFIRM_WORD}</span> below to confirm. Your session must still be fresh — if you haven&apos;t signed in recently, please sign out and sign in again first.
                  </p>
                  <Input
                    id="delete-confirm"
                    placeholder={`Type ${CONFIRM_WORD} to confirm`}
                    value={confirmText}
                    onChange={(e) => {
                      setConfirmText(e.target.value)
                      if (error) setError("")
                    }}
                    disabled={isPending}
                    className="font-mono"
                  />
                </div>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isPending}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleDelete}
            disabled={!canSubmit || isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting..." : "Permanently Delete Account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
