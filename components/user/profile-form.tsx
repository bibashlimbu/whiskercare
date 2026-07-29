"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon, SaveIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useSession, authClient } from "@/lib/auth-client"
import { profileSchema, type ProfileFormValues } from "@/validation/account"

export function ProfileForm() {
  const { data: session, isPending: sessionLoading } = useSession()
  const [isPending, setIsPending] = useState(false)

  const user = session?.user

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.name ?? "",
    },
  })

  if (sessionLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        Loading profile...
      </div>
    )
  }

  if (!user) return null

  async function onSubmit(values: ProfileFormValues) {
    setIsPending(true)
    try {
      const result = await authClient.updateUser({ name: values.name })
      if (result.error) {
        toast.error(result.error.message ?? "Failed to update profile")
      } else {
        toast.success("Profile updated")
      }
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Your name" disabled={isPending} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-1">
          <FormLabel>Email</FormLabel>
          <Input value={user.email} disabled className="bg-muted" />
          <p className="text-xs text-muted-foreground">
            Email changes will be available in a future update.
          </p>
        </div>

        <div className="pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2Icon className="mr-2 size-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 size-4" />
            )}
            Save Changes
          </Button>
        </div>
      </form>
    </Form>
  )
}
