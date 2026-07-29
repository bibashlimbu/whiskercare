"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  EyeOffIcon,
  LinkIcon,
  GlobeIcon,
  LayersIcon,
  PlusIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  reorderNavItems,
  deleteNavItem,
  countNavItemChildren,
  updateNavItem,
} from "@/actions/navigation"
import { NavEditorPanel } from "./nav-editor-panel"
import { NavItemCreateDialog } from "./nav-item-create-dialog"
import type { AdminNavItem, AdminNavChild } from "@/db/query/navigation"
import type { CategoryFlat } from "@/db/query/category"

type NavWorkspaceProps = {
  navTree: AdminNavItem[]
  categories: CategoryFlat[]
}

export function NavWorkspace({ navTree, categories }: NavWorkspaceProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [selectedItem, setSelectedItem] = useState<AdminNavItem | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    label: string
    childCount: number
  } | null>(null)
  const [editTarget, setEditTarget] = useState<AdminNavItem | null>(null)
  const [editChildTarget, setEditChildTarget] = useState<{
    child: AdminNavChild
    parent: AdminNavItem
  } | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createParentId, setCreateParentId] = useState<string | null>(null)

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleMoveUp = () => {
    const idx = navTree.findIndex((i) => i.id === selectedItem?.id)
    if (idx <= 0) return
    const orderedIds = navTree.map((i) => i.id)
      ;[orderedIds[idx - 1], orderedIds[idx]] = [orderedIds[idx], orderedIds[idx - 1]]
    startTransition(async () => {
      try {
        const result = await reorderNavItems(null, orderedIds)
        if (result.success) router.refresh()
        else toast.error(result.message)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not reorder")
      }
    })
  }

  const handleMoveDown = () => {
    const idx = navTree.findIndex((i) => i.id === selectedItem?.id)
    if (idx < 0 || idx >= navTree.length - 1) return
    const orderedIds = navTree.map((i) => i.id)
      ;[orderedIds[idx], orderedIds[idx + 1]] = [orderedIds[idx + 1], orderedIds[idx]]
    startTransition(async () => {
      try {
        const result = await reorderNavItems(null, orderedIds)
        if (result.success) router.refresh()
        else toast.error(result.message)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not reorder")
      }
    })
  }

  const openDelete = async (item: AdminNavItem) => {
    const childCount = await countNavItemChildren(item.id)
    setDeleteTarget({ id: item.id, label: item.label, childCount })
  }

  const handleDelete = () => {
    if (!deleteTarget) return Promise.resolve()
    const { id, label } = deleteTarget
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        try {
          const result = await deleteNavItem(id)
          if (result.success) {
            toast.success(`"${label}" deleted`)
            if (selectedItem?.id === id) setSelectedItem(null)
            if (editTarget?.id === id) setEditTarget(null)
            if (editChildTarget?.child.id === id) setEditChildTarget(null)
            setDeleteTarget(null)
            router.refresh()
          } else {
            toast.error(result.message || "Failed to delete")
          }
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not delete")
        } finally {
          resolve()
        }
      })
    })
  }

  const handleDeleteChild = (child: AdminNavChild, _parent: AdminNavItem) => {
    setDeleteTarget({ id: child.id, label: child.label, childCount: 0 })
  }

  const handleSaveItem = (values: Record<string, unknown>) => {
    const targetId = editChildTarget?.child.id ?? editTarget?.id ?? selectedItem?.id
    if (!targetId) return
    startTransition(async () => {
      try {
        const result = await updateNavItem(targetId, values as Parameters<typeof updateNavItem>[1])
        if (result.success) {
          toast.success("Nav item saved")
          if (result.navItem) {
            const fresh = result.navItem as unknown as AdminNavItem
            if (editChildTarget) {
              setEditChildTarget((prev) => prev ? { ...prev, child: { ...prev.child, ...fresh } } : null)
            } else {
              setSelectedItem((prev) => prev ? { ...prev, ...fresh } : null)
              setEditTarget(null)
            }
          } else {
            setEditTarget(null)
            setEditChildTarget(null)
          }
          router.refresh()
        } else {
          toast.error(result.message || "Could not save")
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save")
      }
    })
  }

  const linkTypeIcon = (type: string) => {
    switch (type) {
      case "category":
        return <LayersIcon className="size-3.5" />
      case "external":
        return <GlobeIcon className="size-3.5" />
      default:
        return <LinkIcon className="size-3.5" />
    }
  }

  const editingItem = editChildTarget
    ? ({ ...editChildTarget.child, parentId: editChildTarget.parent.id }) as unknown as AdminNavItem
    : editTarget

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Navigation</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage your storefront mega-menu. Add, reorder, and organize top-level items and their dropdown columns.
          </p>
        </div>
        <Button onClick={() => { setCreateParentId(null); setCreateOpen(true) }} size="sm">
          <PlusIcon data-icon="inline-start" /> Add item
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader className="border-b border-border">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Menu items</CardTitle>
                <p className="text-sm text-muted-foreground">Select an item to edit its details.</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 p-2">
            {navTree.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No nav items yet. Run <code className="rounded bg-muted px-1 py-0.5 text-xs">npm run db:seed:nav</code> to seed.
              </p>
            )}
            {navTree.map((item) => {
              const isSelected = selectedItem?.id === item.id
              const isExpanded = expandedItems.has(item.id)
              const hasChildren = item.children.length > 0

              return (
                <div key={item.id}>
                  <div className="flex items-center">
                    {hasChildren ? (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleExpand(item.id) }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation()
                            toggleExpand(item.id)
                          }
                        }}
                        className="shrink-0 rounded p-0.5 hover:bg-muted"
                      >
                        {isExpanded ? (
                          <ChevronDownIcon className="size-3.5" />
                        ) : (
                          <ChevronRightIcon className="size-3.5" />
                        )}
                      </button>
                    ) : (
                      <span className="w-[18px] shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className={`flex flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${isSelected
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-foreground hover:bg-muted/50"
                        }`}
                    >
                      <span className="shrink-0">{linkTypeIcon(item.linkType)}</span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {hasChildren && (
                        <Badge variant="secondary" className="h-4 rounded-full px-1.5 text-[9px] font-bold leading-none">
                          {item.children.length}
                        </Badge>
                      )}
                      {!item.isActive && (
                        <EyeOffIcon className="size-3.5 shrink-0 text-muted-foreground/50" />
                      )}
                    </button>
                  </div>

                  {isExpanded && hasChildren && (
                    <div className="ml-7 flex flex-col border-l border-border pl-2">
                      {item.children.map((child) => {
                        const isChildSelected = editChildTarget?.child.id === child.id
                        return (
                          <div key={child.id} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => setEditChildTarget({ child, parent: item })}
                              className={`flex flex-1 items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors ${isChildSelected
                                  ? "bg-primary/10 text-primary font-medium"
                                  : "text-foreground/70 hover:bg-muted/50"
                                }`}
                            >
                              <span className="shrink-0">{linkTypeIcon(child.linkType)}</span>
                              <span className="flex-1 truncate">{child.label}</span>
                              {child.columnGroup && (
                                <Badge variant="outline" className="h-3.5 rounded-full px-1 text-[8px] leading-none">
                                  {child.columnGroup}
                                </Badge>
                              )}
                              {child.badge && (
                                <Badge variant="default" className="h-3.5 rounded-full px-1 text-[8px] leading-none">
                                  {child.badge}
                                </Badge>
                              )}
                              {!child.isActive && (
                                <EyeOffIcon className="size-3 shrink-0 text-muted-foreground/40" />
                              )}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          {(editTarget || editChildTarget) && editingItem ? (
            <NavEditorPanel
              item={editingItem}
              categories={categories}
              saving={isPending}
              onSave={handleSaveItem}
              onAddChild={editChildTarget ? undefined : () => { setCreateParentId(editTarget!.id); setCreateOpen(true) }}
              onDelete={() => {
                if (editChildTarget) {
                  handleDeleteChild(editChildTarget.child, editChildTarget.parent)
                } else if (editTarget) {
                  openDelete(editTarget)
                }
              }}
              onBack={() => {
                setEditTarget(null)
                setEditChildTarget(null)
              }}
            />
          ) : selectedItem ? (
            <NavEditorPanel
              item={selectedItem}
              categories={categories}
              saving={isPending}
              onSave={handleSaveItem}
              onAddChild={() => { setCreateParentId(selectedItem.id); setCreateOpen(true) }}
              onDelete={() => openDelete(selectedItem)}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
            />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <p className="text-sm font-medium text-foreground">No item selected</p>
                <p className="text-xs text-muted-foreground">
                  Select a nav item from the list or create new items via the seed or actions.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete nav item</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.label}</strong>?
              {deleteTarget && deleteTarget.childCount > 0 && (
                <span className="mt-2 block text-destructive">
                  This item has {deleteTarget.childCount} sub-item{deleteTarget.childCount === 1 ? "" : "s"} that will also be deleted.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <NavItemCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        categories={categories}
        parentId={createParentId}
        onCreated={(item) => {
          if (!createParentId) {
            setSelectedItem({ ...item, children: [] })
          }
          router.refresh()
        }}
      />
    </div>
  )
}
