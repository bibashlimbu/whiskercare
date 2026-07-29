"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Send, AlertCircle, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/admin/confirm-delete-dialog"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { sendPromotionalEmail, type SendHistoryEntry } from "@/actions/promotional-email"

type Props = {
  initialRecipientCount: number
  initialHistory: SendHistoryEntry[]
}

export function MarketingWorkspace({ initialRecipientCount, initialHistory }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [result, setResult] = useState<{
    totalRecipients: number
    successCount: number
    failureCount: number
  } | null>(null)
  const [history, setHistory] = useState<SendHistoryEntry[]>(initialHistory)

  const recipientCount = initialRecipientCount
  const canSend = subject.trim().length > 0 && body.trim().length > 0 && !isPending

  async function handleSend() {
    startTransition(async () => {
      try {
        const res = await sendPromotionalEmail({ subject: subject.trim(), body: body.trim() })
        if (!res.success) {
          toast.error(res.message ?? "Failed to send promotional email")
          return
        }
        setResult({ totalRecipients: res.totalRecipients, successCount: res.successCount, failureCount: res.failureCount })
        setSubject("")
        setBody("")
        toast.success(`Email sent to ${res.successCount} recipient(s)`)
        router.refresh()
      } catch {
        toast.error("Failed to send promotional email")
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Marketing</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compose Email</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              placeholder="Email subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="body">Body</Label>
            <RichTextEditor
              value={body}
              onChange={setBody}
              placeholder="Write your promotional email..."
              className="min-h-48"
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/30 p-4">
            <div className="text-sm text-muted-foreground">
              This will send to{" "}
              <span className="font-medium text-foreground">{recipientCount}</span>{" "}
              opted-in user{recipientCount !== 1 ? "s" : ""}.
            </div>
            <ConfirmDialog
              onConfirm={handleSend}
              title="Send Promotional Email"
              description={`This will send to ${recipientCount} opted-in user${recipientCount !== 1 ? "s" : ""}. Are you sure you want to proceed?`}
              confirmLabel="Send"
              confirmVariant="default"
            >
              <Button disabled={!canSend}>
                <Send className="mr-2 h-4 w-4" />
                {isPending ? "Sending..." : "Send"}
              </Button>
            </ConfirmDialog>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Send Result</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 rounded-lg border bg-card p-4">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <div>
                  <div className="text-2xl font-bold">{result.successCount}</div>
                  <div className="text-xs text-muted-foreground">Sent</div>
                </div>
              </div>
              {result.failureCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border bg-card p-4">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <div>
                    <div className="text-2xl font-bold">{result.failureCount}</div>
                    <div className="text-xs text-muted-foreground">Failed</div>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border bg-card p-4">
                <Send className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-2xl font-bold">{result.totalRecipients}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Send History</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No promotional emails sent yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sent At</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Recipients</TableHead>
                    <TableHead>Succeeded</TableHead>
                    <TableHead>Failed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(entry.sentAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="max-w-60 truncate">{entry.subject}</TableCell>
                      <TableCell>{entry.totalRecipients}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400">
                          {entry.successCount}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {entry.failureCount > 0 ? (
                          <Badge variant="outline" className="bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400">
                            {entry.failureCount}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
