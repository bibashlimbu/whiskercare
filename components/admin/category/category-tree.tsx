"use client"

import { ChevronRightIcon, EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon, EyeOffIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { CategoryNode } from "@/db/query/category"

type CategoryTreeProps = {
  nodes: CategoryNode[]
  depth?: number
  selectedId?: string
  onSelect?: (category: CategoryNode) => void
  onEdit: (category: CategoryNode) => void
  onAddChild: (parent: CategoryNode) => void
  onDelete: (category: CategoryNode) => void
  onToggleActive?: (category: CategoryNode) => void
}

export function CategoryTree({
  nodes,
  depth = 0,
  selectedId,
  onSelect,
  onEdit,
  onAddChild,
  onDelete,
  onToggleActive,
}: CategoryTreeProps) {
  if (nodes.length === 0 && depth === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="text-sm text-muted-foreground">No categories yet.</p>
        <p className="text-xs text-muted-foreground">
          Create your first category to get started.
        </p>
      </div>
    )
  }

  return (
    <ul className={`space-y-1 ${depth > 0 ? "ml-6 border-l border-border pl-3" : ""}`}>
      {nodes.map((node) => (
        <CategoryTreeItem
          key={node.id}
          node={node}
          depth={depth}
          selectedId={selectedId}
          onSelect={onSelect}
          onEdit={onEdit}
          onAddChild={onAddChild}
          onDelete={onDelete}
          onToggleActive={onToggleActive}
        />
      ))}
    </ul>
  )
}

type CategoryTreeItemProps = {
  node: CategoryNode
  depth: number
  selectedId?: string
  onSelect?: (category: CategoryNode) => void
  onEdit: (category: CategoryNode) => void
  onAddChild: (parent: CategoryNode) => void
  onDelete: (category: CategoryNode) => void
  onToggleActive?: (category: CategoryNode) => void
}

function CategoryTreeItem({
  node,
  depth,
  selectedId,
  onSelect,
  onEdit,
  onAddChild,
  onDelete,
  onToggleActive,
}: CategoryTreeItemProps) {
  const hasChildren = node.children.length > 0
  const isSelected = selectedId === node.id

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onSelect?.(node)
    }
  }

  return (
    <li>
      <Collapsible>
        <div
          role="button"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className={`group flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-muted/30 ${
            isSelected
              ? "border-primary/50 bg-muted/50"
              : "border-border"
          }`}
          onClick={() => onSelect?.(node)}
        >
          {hasChildren ? (
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={(event) => event.stopPropagation()}
                className="size-6 shrink-0 text-muted-foreground data-[state=open]:[&_svg]:rotate-90"
              >
                <ChevronRightIcon className="size-3.5 transition-transform" />
              </Button>
            </CollapsibleTrigger>
          ) : (
            <div className="size-6 shrink-0" />
          )}

          <span
            className={`flex-1 text-sm font-medium ${
              !node.isActive
                ? "text-muted-foreground line-through"
                : "text-foreground"
            }`}
          >
            {node.name}
          </span>
          <span className="hidden text-[11px] text-muted-foreground/60 md:inline">
            /{node.slug}
          </span>
          <ActionsDropdown
            node={node}
            onEdit={onEdit}
            onAddChild={onAddChild}
            onDelete={onDelete}
            onToggleActive={onToggleActive}
          />
        </div>

        {hasChildren && (
          <CollapsibleContent>
            <CategoryTree
              nodes={node.children}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              onEdit={onEdit}
              onAddChild={onAddChild}
              onDelete={onDelete}
              onToggleActive={onToggleActive}
            />
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  )
}

function ActionsDropdown({
  node,
  onEdit,
  onAddChild,
  onDelete,
  onToggleActive,
}: {
  node: CategoryNode
  onEdit: (category: CategoryNode) => void
  onAddChild: (parent: CategoryNode) => void
  onDelete: (category: CategoryNode) => void
  onToggleActive?: (category: CategoryNode) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={(event) => event.stopPropagation()}
          className="size-7 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 text-muted-foreground hover:text-foreground"
        >
          <EllipsisIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onEdit(node)}>
          <PencilIcon className="size-3.5 mr-2" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onAddChild(node)}>
          <PlusIcon className="size-3.5 mr-2" />
          Add subcategory
        </DropdownMenuItem>
        {onToggleActive && (
          <DropdownMenuItem onClick={() => onToggleActive(node)}>
            <EyeOffIcon className="size-3.5 mr-2" />
            {node.isActive ? "Make hidden" : "Make visible"}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => onDelete(node)}
        >
          <Trash2Icon className="size-3.5 mr-2" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
