"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUpIcon, ArrowDownIcon, PlusIcon, Trash2Icon, EyeIcon, EyeOffIcon, PencilIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { reorderLandingSections, deleteLandingSection, updateLandingSection } from "@/actions/landing-sections"
import type { LandingSectionWithMeta } from "@/db/query/landing-sections"

type LandingSectionsWorkspaceProps = {
  sections: LandingSectionWithMeta[]
}

export function LandingSectionsWorkspace({ sections }: LandingSectionsWorkspaceProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  const handleToggle = (id: string, current: boolean) => {
    startTransition(async () => {
      const result = await updateLandingSection(id, { isActive: !current })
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
      const result = await deleteLandingSection(id)
      if (!result.success) {
        toast.error(result.message || "Could not remove")
      } else {
        toast.success("Section removed")
        router.refresh()
      }
    })
  }

  const handleMove = (index: number, direction: -1 | 1) => {
    const newIds = [...sections.map((s) => s.id)]
    const target = index + direction
    if (target < 0 || target >= newIds.length) return
    ;[newIds[index], newIds[target]] = [newIds[target], newIds[index]]
    startTransition(async () => {
      const result = await reorderLandingSections(newIds)
      if (!result.success) {
        toast.error(result.message || "Could not reorder")
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Landing Sections</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Create re-usable sections for your landing page. Each section can be manually curated or auto-populated by rules.
            Sections render after Hot Picks on the storefront.
          </p>
        </div>
        <Link href="/admin/landing-sections/new">
          <Button className="shrink-0">
            <PlusIcon data-icon="inline-start" />
            New section
          </Button>
        </Link>
      </div>

      {sections.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">No landing sections yet</p>
          <p className="text-xs text-muted-foreground">
            Create your first section to feature products on the landing page.
          </p>
          <Link href="/admin/landing-sections/new">
            <Button>
              <PlusIcon data-icon="inline-start" />
              Create section
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Order</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-32">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sections.map((section, index) => (
                  <TableRow key={section.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={index <= 0}
                          onClick={() => handleMove(index, -1)}
                          className="size-7"
                        >
                          <ArrowUpIcon className="size-3.5" />
                        </Button>
                        <span className="w-4 text-center text-xs">{index + 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={index >= sections.length - 1}
                          onClick={() => handleMove(index, 1)}
                          className="size-7"
                        >
                          <ArrowDownIcon className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          {section.title}
                        </span>
                        {section.subtitle && (
                          <span className="text-xs text-muted-foreground">{section.subtitle}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={section.type === "manual" ? "default" : "secondary"}>
                        {section.type === "manual" ? "Manual" : "Rule-based"}
                      </Badge>
                      {section.rule && (
                        <span className="ml-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                          {section.rule.categoryName && <span>{section.rule.categoryName}</span>}
                          {section.rule.brandNames.length > 0 && (
                            <span>{section.rule.brandNames.join(", ")}</span>
                          )}
                          {section.rule.minDiscountPercent != null && (
                            <span>min {section.rule.minDiscountPercent}%</span>
                          )}
                          {section.rule.maxDiscountPercent != null && (
                            <span>max {section.rule.maxDiscountPercent}%</span>
                          )}
                        </span>
                      )}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {section.displayMode === "carousel" ? "Carousel" : `${section.columns}-col`}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {section.productCount} / {section.productLimit}
                    </TableCell>
                    <TableCell>
                      <Badge variant={section.isActive ? "default" : "secondary"}>
                        {section.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Link href={`/admin/landing-sections/${section.id}/edit`}>
                          <Button variant="ghost" size="icon" className="size-8" title="Edit">
                            <PencilIcon className="size-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => handleToggle(section.id, section.isActive)}
                          title={section.isActive ? "Hide" : "Show"}
                        >
                          {section.isActive ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
                        </Button>
                        <ConfirmDeleteDialog onConfirm={() => handleRemove(section.id)} itemLabel="landing section">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </ConfirmDeleteDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
