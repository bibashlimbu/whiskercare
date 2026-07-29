"use client"

import { useEffect, useState, useTransition } from "react"
import { MapPinIcon, PlusIcon, Trash2Icon, StarIcon, StarOffIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/admin/confirm-delete-dialog"
import { DynamicAddressForm, useDynamicAddressForm, extractAddressFields, type AddressFormValues } from "@/components/shared/address-form"
import { getAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress, type SavedAddress } from "@/actions/addresses"
import { getActiveFieldSet } from "@/lib/addresses/field-sets"

export function AddressesSection() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(null)
  const [isPending, startTransition] = useTransition()

  const form = useDynamicAddressForm()
  const fieldSet = getActiveFieldSet()

  useEffect(() => {
    loadAddresses()
  }, [])

  async function loadAddresses() {
    setLoading(true)
    const data = await getAddresses()
    setAddresses(data)
    setLoading(false)
  }

  function handleAdd() {
    setEditingId(null)
    form.reset()
    setShowForm(true)
  }

  function handleEdit(addr: SavedAddress) {
    setEditingId(addr.id)
    form.reset({ label: addr.label ?? "", ...addr.fields })
    setShowForm(true)
  }

  function handleCancel() {
    setShowForm(false)
    setEditingId(null)
    form.reset()
  }

  async function handleSubmit(values: AddressFormValues) {
    const fields = extractAddressFields(values)
    const label = values.label || undefined

    startTransition(async () => {
      if (editingId) {
        await updateAddress(editingId, { label, fields })
      } else {
        const isFirst = addresses.length === 0
        await createAddress({ label, fields, isDefault: isFirst })
      }
      setShowForm(false)
      setEditingId(null)
      form.reset()
      await loadAddresses()
    })
  }

  async function handleSetDefault(id: string) {
    startTransition(async () => {
      await setDefaultAddress(id)
      await loadAddresses()
    })
  }

  async function handleDelete() {
    if (!deleteTarget) return
    startTransition(async () => {
      await deleteAddress(deleteTarget.id)
      setDeleteTarget(null)
      await loadAddresses()
    })
  }

  function formatAddressFields(fields: Record<string, string>) {
    const displayOrder = fieldSet.filter((f) => f.name !== "label").map((f) => f.name)
    return displayOrder
      .filter((name) => fields[name])
      .map((name) => fields[name])
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPinIcon className="size-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">Saved Addresses</h2>
        </div>
        {!showForm && (
          <Button size="sm" onClick={handleAdd} disabled={isPending}>
            <PlusIcon className="mr-1 size-4" />
            Add Address
          </Button>
        )}
      </div>

      <Dialog open={showForm} onOpenChange={(open) => { if (!open) handleCancel() }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Address" : "Add Address"}</DialogTitle>
          </DialogHeader>
          <DynamicAddressForm
            form={form}
            disabled={isPending}
            showLabel
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
              Cancel
            </Button>
            <Button size="sm" onClick={form.handleSubmit(handleSubmit)} disabled={isPending}>
              {editingId ? "Update Address" : "Save Address"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading addresses...</p>
      ) : addresses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-10 text-center">
          <MapPinIcon className="mx-auto size-8 text-muted-foreground/40" />
          <p className="mt-2 text-sm text-muted-foreground">No saved addresses yet.</p>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {addresses.map((addr) => (
            <Card key={addr.id} className={addr.isDefault ? "border-primary" : ""}>
              <CardContent className="pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1 min-w-0">
                    {addr.label && (
                      <span className="text-sm font-medium text-foreground">
                        {addr.label}
                      </span>
                    )}
                    <div className="mt-1 space-y-0.5">
                      {formatAddressFields(addr.fields).map((line, i) => (
                        <p key={i} className="text-sm text-muted-foreground">
                          {line}
                        </p>
                      ))}
                    </div>
                    {addr.isDefault && (
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                        <StarIcon className="size-3" />
                        Default
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0"
                      onClick={() => handleSetDefault(addr.id)}
                      disabled={isPending || addr.isDefault}
                      title={addr.isDefault ? "Already default" : "Set as default"}
                    >
                      {addr.isDefault ? (
                        <StarIcon className="size-4 text-primary" />
                      ) : (
                        <StarOffIcon className="size-4 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0"
                      onClick={() => handleEdit(addr)}
                      disabled={isPending}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(addr)}
                      disabled={isPending}
                    >
                      <Trash2Icon className="size-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        title="Delete Address"
        description={`Are you sure you want to delete ${deleteTarget?.label ? `"${deleteTarget.label}"` : "this address"}?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  )
}
