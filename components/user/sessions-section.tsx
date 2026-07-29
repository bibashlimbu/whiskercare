"use client"

import { useState, useEffect, useCallback } from "react"
import { ShieldIcon, SmartphoneIcon, MonitorIcon, GlobeIcon, LogOutIcon } from "lucide-react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth-client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { getSessions, revokeSession, revokeOtherSessions } from "@/actions/sessions"

type SessionEntry = {
  id: string
  token: string
  createdAt: Date
  updatedAt: Date
  userId: string
  expiresAt: Date
  ipAddress?: string | null
  userAgent?: string | null
}

function parseUA(ua: string | null | undefined): { browser: string; os: string } {
  if (!ua) return { browser: "Unknown", os: "Unknown" }

  const os =
    /windows/i.test(ua) ? "Windows"
      : /mac os|macintosh/i.test(ua) ? "macOS"
        : /linux/i.test(ua) && !/android/i.test(ua) ? "Linux"
          : /android/i.test(ua) ? "Android"
            : /ios|iphone|ipad|ipod/i.test(ua) ? "iOS"
              : "Unknown"

  const browser =
    /firefox/i.test(ua) && !/seamonkey/i.test(ua) ? "Firefox"
      : /chrome/i.test(ua) && !/edge|edg|opr/i.test(ua) ? "Chrome"
        : /safari/i.test(ua) && !/chrome|edge|edg|opr/i.test(ua) ? "Safari"
          : /edge|edg/i.test(ua) ? "Edge"
            : /opr/i.test(ua) ? "Opera"
              : "Unknown"

  return { browser, os }
}

const deviceIcon = (os: string) => {
  switch (os) {
    case "iOS":
    case "Android":
      return SmartphoneIcon
    default:
      return MonitorIcon
  }
}

function formatDate(iso: Date): string {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function SessionsSection() {
  const { data: sessionData } = useSession()
  const [sessions, setSessions] = useState<SessionEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [revoking, setRevoking] = useState<string | null>(null)

  const fetchSessions = useCallback(async () => {
    setLoading(true)
    const result = await getSessions()
    if (result.success) {
      setSessions(result.sessions as SessionEntry[])
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchSessions()
  }, [fetchSessions])

  const currentSessionId = sessionData?.session?.id

  async function handleRevoke(token: string) {
    setRevoking(token)
    const result = await revokeSession(token)
    if (result.success) {
      setSessions((prev) => prev.filter((s) => s.token !== token))
      toast.success("Session revoked")
    } else {
      toast.error(result.message)
    }
    setRevoking(null)
  }

  async function handleRevokeOthers() {
    setRevoking("all")
    const result = await revokeOtherSessions()
    if (result.success) {
      const current = sessions.find((s) => s.id === currentSessionId)
      setSessions(current ? [current] : [])
      toast.success("All other sessions revoked")
    } else {
      toast.error(result.message)
    }
    setRevoking(null)
  }

  return (
    <Card>
      <CardContent>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <ShieldIcon className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">
              Active Sessions
            </h2>
          </div>
          {sessions.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevokeOthers}
              disabled={revoking === "all"}
            >
              <LogOutIcon className="size-4 mr-1.5" />
              Log out other devices
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          Sessions are active for 1 day. You can revoke access for any session
          below except your current one.
        </p>

        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-lg bg-muted/50 animate-pulse"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active sessions found.</p>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const { browser, os } = parseUA(session.userAgent)
              const Icon = deviceIcon(os)
              const isCurrent = session.id === currentSessionId

              return (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-border p-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="size-5 shrink-0 mt-0.5 text-muted-foreground" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {browser} &middot; {os}
                        </span>
                        {isCurrent && (
                          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                            Current device
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
                        <span className="flex items-center gap-1">
                          <GlobeIcon className="size-3" />
                          {session.ipAddress ?? "—"}
                        </span>
                        <span>Created {formatDate(session.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  {!isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevoke(session.token)}
                      disabled={revoking === session.token}
                      className="shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      {revoking === session.token ? "Revoking..." : "Revoke"}
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
