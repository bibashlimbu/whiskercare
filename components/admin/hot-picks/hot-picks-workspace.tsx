"use client"

import { useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowUpIcon, ArrowDownIcon, PlusIcon, Trash2Icon, EyeIcon, EyeOffIcon } from "lucide-react"
import { toast } from "sonner"

import { Pagination } from "@/components/ui/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AddHotPickDialog } from "./add-hot-pick-dialog"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { addHotPick, updateHotPick, removeHotPick, reorderHotPicks } from "@/actions/hot-picks"

type PickItem = {
  id: string
  productId: string
  productName: string
  productSlug: string
  productImage: string | null
  productBrand: string | null
  position: number
  isActive: boolean
  label: string | null
}

type AutoPickItem = {
  productId: string
  productName: string
  productSlug: string
  productImage: string | null
  productBrand: string | null
  weeklySold: number
}

type HotPicksWorkspaceProps = {
  picks: PickItem[]
  autoPicks: AutoPickItem[]
  total: number
  totalPages: number
  label: string
  firstPickId: string | null
  allIds: string[]
  allProductIds: string[]
}

export function HotPicksWorkspace({
  picks,
  autoPicks,
  total,
  totalPages,
  label: canonicalLabel,
  firstPickId,
  allIds,
  allProductIds,
}: HotPicksWorkspaceProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [label, setLabel] = useState(canonicalLabel)
  const [addOpen, setAddOpen] = useState(false)
  const page = Number(searchParams.get("page")) || 1
  const pageStart = picks.length > 0 ? Math.max(0, allIds.indexOf(picks[0].id)) : 0

  const goToPage = (p: number) => {
    router.push(`/admin/hot-picks?page=${p}`)
  }

  const handleToggle = (id: string, current: boolean) => {
    startTransition(async () => {
      const result = await updateHotPick(id, { isActive: !current })
      if (!result.success) {
        toast.error(result.message || "Could not update")
      } else {
        toast.success(current ? "Hidden from storefront" : "Now visible on storefront")
        router.refresh()
      }
    })
  }

  const handleRemove = (id: string) => {
    startTransition(async () => {
      const result = await removeHotPick(id)
      if (!result.success) {
        toast.error(result.message || "Could not remove")
      } else {
        toast.success("Removed from Hot Picks")
        router.refresh()
      }
    })
  }

  const handleMoveUp = (index: number) => {
    const pickId = picks[index].id
    const all = [...allIds]
    const pos = all.indexOf(pickId)
    if (pos <= 0) return
      ;[all[pos - 1], all[pos]] = [all[pos], all[pos - 1]]
    startTransition(async () => {
      const result = await reorderHotPicks(all)
      if (!result.success) {
        toast.error(result.message || "Could not reorder")
      } else {
        router.refresh()
      }
    })
  }

  const handleMoveDown = (index: number) => {
    const pickId = picks[index].id
    const all = [...allIds]
    const pos = all.indexOf(pickId)
    if (pos === all.length - 1) return
      ;[all[pos], all[pos + 1]] = [all[pos + 1], all[pos]]
    startTransition(async () => {
      const result = await reorderHotPicks(all)
      if (!result.success) {
        toast.error(result.message || "Could not reorder")
      } else {
        router.refresh()
      }
    })
  }

  const handleLabelSave = () => {
    if (!firstPickId) return
    startTransition(async () => {
      const result = await updateHotPick(firstPickId, { label: label || null })
      if (!result.success) {
        toast.error(result.message || "Could not update label")
      } else {
        toast.success("Label saved")
        router.refresh()
      }
    })
  }

  const handleAdd = (productId: string) => {
    startTransition(async () => {
      const result = await addHotPick({ productId })
      if (!result.success) {
        toast.error(result.message || "Could not add product")
      } else {
        setAddOpen(false)
        router.refresh()
      }
    })
  }

  const existingProductIds = new Set(allProductIds)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Hot Picks of the Week</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Curate a row of featured products for the landing page. Products appear in order on the storefront.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="shrink-0">
          <PlusIcon data-icon="inline-start" />
          Add product
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="max-w-xs"
          placeholder="Section title"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={handleLabelSave}
          disabled={isPending}
        >
          Save title
        </Button>
      </div>

      {total === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <p className="text-sm font-medium text-foreground">No hot picks yet</p>
            <p className="text-xs text-muted-foreground">
              Add products to create a curated section on your landing page.
            </p>
            <Button onClick={() => setAddOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add product
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Order</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-28">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {picks.map((pick, index) => {
                  const globalPos = allIds.indexOf(pick.id)
                  return (
                  <TableRow key={pick.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={globalPos <= 0}
                          onClick={() => handleMoveUp(index)}
                          className="size-7"
                        >
                          <ArrowUpIcon className="size-3.5" />
                        </Button>
                        <span className="w-4 text-center text-xs">{pageStart + index + 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={globalPos >= allIds.length - 1}
                          onClick={() => handleMoveDown(index)}
                          className="size-7"
                        >
                          <ArrowDownIcon className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                          {pick.productImage ? (
                            <img
                              src={pick.productImage}
                              alt={pick.productName}
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-muted-foreground/40 text-lg">
                              🐾
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground">
                            {pick.productName}
                          </span>
                          {pick.productBrand && (
                            <span className="text-xs text-muted-foreground">
                              {pick.productBrand}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={pick.isActive ? "default" : "secondary"}>
                        {pick.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => handleToggle(pick.id, pick.isActive)}
                          title={pick.isActive ? "Hide" : "Show"}
                        >
                          {pick.isActive ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
                        </Button>
                        <ConfirmDeleteDialog onConfirm={() => handleRemove(pick.id)} itemLabel="hot pick">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                            title="Remove"
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </ConfirmDeleteDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              </TableBody>
            </Table>
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />
        </>
      )}

      <AddHotPickDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        existingProductIds={existingProductIds}
        onSelect={handleAdd}
        disabled={isPending}
      />

      {autoPicks.length > 0 && (
        <div>
          <h2 className="mb-1 text-lg font-semibold tracking-tight text-foreground">
            Best sellers this week
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Products that sold the most in the last 7 days. Automatically added to the public Hot Picks section.
          </p>
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                  <TableHead className="w-32">Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {autoPicks.map((pick) => (
                  <TableRow key={pick.productId}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                          {pick.productImage ? (
                            <img
                              src={pick.productImage}
                              alt={pick.productName}
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-muted-foreground/40 text-lg">
                              🐾
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground">
                            {pick.productName}
                          </span>
                          {pick.productBrand && (
                            <span className="text-xs text-muted-foreground">
                              {pick.productBrand}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-primary/30 text-primary">
                        Auto
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      Sold {pick.weeklySold} this week
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
