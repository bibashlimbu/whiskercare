import Link from "next/link"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { UserIcon, MapPinIcon, BellIcon, ShieldIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { ProfileSection } from "@/components/user/profile-section"
import { AddressesSection } from "@/components/user/addresses-section"
import { NotificationPreferencesSection } from "@/components/user/notification-preferences-section"
import { SessionsSection } from "@/components/user/sessions-section"
import { DeleteAccountDialog } from "@/components/user/delete-account-dialog"
import { getUserPreferences, hasCredentialAccount } from "@/db/query/user-preferences"
import { Separator } from "@/components/ui/separator"

const tabs = [
  { key: "profile", label: "Profile", icon: UserIcon },
  { key: "addresses", label: "Addresses", icon: MapPinIcon },
  { key: "notifications", label: "Notifications", icon: BellIcon },
  { key: "security", label: "Security", icon: ShieldIcon },
] as const

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab: rawTab } = await searchParams
  const activeTab =
    rawTab === "addresses" ? "addresses"
    : rawTab === "notifications" ? "notifications"
    : rawTab === "security" ? "security"
    : "profile"

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        My Account
      </h1>

      <nav className="flex w-fit gap-1 rounded-xl border border-border bg-card p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Link
            key={key}
            href={`/user/account?tab=${key}`}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              activeTab === key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        ))}
      </nav>

      {activeTab === "profile" && <ProfileSection />}
      {activeTab === "addresses" && <AddressesSection />}
      {activeTab === "notifications" && <NotificationsTab />}
      {activeTab === "security" && <SecurityTab />}
    </div>
  )
}

async function NotificationsTab() {
  const session = await auth.api.getSession({ headers: await headers() })
  const preferences = session?.user?.id
    ? await getUserPreferences(session.user.id)
    : { promotionalEmailsOptIn: false }

  return <NotificationPreferencesSection initialOptIn={preferences.promotionalEmailsOptIn} />
}

async function SecurityTab() {
  const session = await auth.api.getSession({ headers: await headers() })
  const hasPassword = session?.user?.id ? await hasCredentialAccount(session.user.id) : false

  return (
    <div className="flex flex-col gap-6">
      <SessionsSection />
      <Separator />
      <DeleteAccountDialog hasPassword={hasPassword} />
    </div>
  )
}
