"use client"

import { ProductPickerDialog } from "@/components/admin/product-picker-dialog"

type AddHotPickDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingProductIds: Set<string>
  onSelect: (productId: string) => void
  disabled?: boolean
}

export function AddHotPickDialog(props: AddHotPickDialogProps) {
  return (
    <ProductPickerDialog
      {...props}
      title="Add product to Hot Picks"
      description="Search and select a product to feature on the landing page."
    />
  )
}
