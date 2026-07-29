"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  PlusIcon,
  PencilIcon,
  AlertTriangleIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Pagination } from "@/components/ui/pagination"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  createShippingZone,
  updateShippingZone,
  deleteShippingZone,
  toggleShippingZone,
  updateShippingSettings,
} from "@/actions/shipping"
import { ConfirmDeleteDialog } from "@/components/admin/confirm-delete-dialog"
import { NEPAL_DISTRICTS } from "@/lib/shipping/districts"

type Zone = {
  id: string
  name: string
  districts: string[]
  rate: string
  isActive: boolean
}

type Props = {
  zones: Zone[]
  settings: { defaultRate: string }
  page: number
  totalPages: number
}

const PLACEHOLDER_RATE = 100

export function ShippingWorkspace({
  zones,
  settings,
  page,
  totalPages,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [defaultRate, setDefaultRate] = useState(settings.defaultRate)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingZone, setEditingZone] = useState<Zone | null>(null)
  const [formName, setFormName] = useState("")
  const [formDistricts, setFormDistricts] = useState<string[]>([])
  const [formRate, setFormRate] = useState("")
  const [districtSearch, setDistrictSearch] = useState("")

  const isDefaultConfigured =
    Number(settings.defaultRate) !== PLACEHOLDER_RATE

  const goToPage = (p: number) => {
    const params = new URLSearchParams()
    params.set("page", String(p))
    router.push(`/admin/shipping?${params.toString()}`)
  }

  function openCreateDialog() {
    setEditingZone(null)
    setFormName("")
    setFormDistricts([])
    setFormRate("")
    setDistrictSearch("")
    setDialogOpen(true)
  }

  function openEditDialog(zone: Zone) {
    setEditingZone(zone)
    setFormName(zone.name)
    setFormDistricts([...zone.districts])
    setFormRate(zone.rate)
    setDistrictSearch("")
    setDialogOpen(true)
  }

  function toggleDistrict(district: string) {
    setFormDistricts((prev) =>
      prev.includes(district)
        ? prev.filter((d) => d !== district)
        : [...prev, district],
    )
  }

  function handleSaveZone() {
    startTransition(async () => {
      const payload = {
        name: formName,
        districts: formDistricts,
        rate: Number(formRate),
      }

      const result = editingZone
        ? await updateShippingZone(editingZone.id, payload)
        : await createShippingZone(payload)

      if (result.success) {
        toast.success(result.message)
        setDialogOpen(false)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  function handleDeleteZone(id: string) {
    startTransition(async () => {
      const result = await deleteShippingZone(id)
      if (result.success) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  function handleToggleZone(id: string, isActive: boolean) {
    startTransition(async () => {
      const result = await toggleShippingZone(id, isActive)
      if (result.success) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  function handleSaveSettings() {
    startTransition(async () => {
      const result = await updateShippingSettings({
        defaultRate: Number(defaultRate),
      })
      if (result.success) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  const filteredDistricts = NEPAL_DISTRICTS.filter(
    (d) =>
      d.toLowerCase().includes(districtSearch.toLowerCase()) &&
      !formDistricts.includes(d),
  )

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Shipping Configuration
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage shipping zones and default rates for district-based delivery.
        </p>
      </div>

      {/* Warning banner for unconfigured default rate */}
      {!isDefaultConfigured && (
        <div className="flex items-start gap-3 rounded-lg border border-yellow-300 bg-yellow-50 p-4">
          <AlertTriangleIcon className="mt-0.5 size-5 shrink-0 text-yellow-600" />
          <div>
            <p className="text-sm font-medium text-yellow-800">
              Default shipping rate not yet configured
            </p>
            <p className="mt-1 text-sm text-yellow-700">
              Currently using ₹{PLACEHOLDER_RATE} as a placeholder. Set this to
              your actual default rate below. Districts not covered by any zone
              will use this rate.
            </p>
          </div>
        </div>
      )}

      {/* Default rate settings */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground">
          Default Shipping Rate
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Applied to districts not covered by any zone.
        </p>
        <div className="mt-4 flex items-end gap-4">
          <div className="max-w-xs flex-1">
            <label className="text-sm font-medium text-foreground">
              Default Rate (₹)
            </label>
            <Input
              type="number"
              min={0}
              step={0.01}
              value={defaultRate}
              onChange={(e) => setDefaultRate(e.target.value)}
              className="mt-1"
            />
          </div>
          <Button
            onClick={handleSaveSettings}
            disabled={isPending || defaultRate === settings.defaultRate}
          >
            Save
          </Button>
        </div>
      </div>

      {/* Shipping zones table */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Shipping Zones
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {zones.length === 0 && totalPages <= 1
                ? "No shipping zones configured yet"
                : `${zones.length} zone${zones.length !== 1 ? "s" : ""} on this page`}
            </p>
          </div>
          <Button onClick={openCreateDialog}>
            <PlusIcon className="mr-2 size-4" />
            Add Zone
          </Button>
        </div>

        <Separator className="my-4" />

        {zones.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No shipping zones configured yet. All districts will use the default
            rate.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                    Name
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                    Districts
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                    Rate
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="px-3 py-2 text-right font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {zones.map((zone) => (
                  <tr
                    key={zone.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-2 font-medium text-foreground">
                      {zone.name}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      <span>{zone.districts.length} district{zone.districts.length !== 1 ? "s" : ""}</span>
                      <span className="ml-1 text-xs text-muted-foreground truncate">
                        — {zone.districts.slice(0, 3).join(", ")}
                        {zone.districts.length > 3 && ` +${zone.districts.length - 3}`}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-foreground whitespace-nowrap">
                      ₹{Number(zone.rate).toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={zone.isActive ? "default" : "outline"}>
                        {zone.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Switch
                          size="sm"
                          checked={zone.isActive}
                          onCheckedChange={(checked) =>
                            handleToggleZone(zone.id, checked)
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(zone)}
                        >
                          <PencilIcon className="size-4" />
                        </Button>
                        <ConfirmDeleteDialog
                          itemLabel="zone"
                          onConfirm={() => handleDeleteZone(zone.id)}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2Icon className="size-4" />
                          </Button>
                        </ConfirmDeleteDialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </div>

      {/* Create/Edit zone dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingZone ? "Edit Zone" : "Create Zone"}
            </DialogTitle>
            <DialogDescription>
              {editingZone
                ? "Update the zone name, districts, and rate."
                : "Define a shipping zone with a name, list of districts, and flat rate."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium text-foreground">
                Zone Name
              </label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Kathmandu Valley"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Rate (₹)
              </label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={formRate}
                onChange={(e) => setFormRate(e.target.value)}
                placeholder="0 for free shipping"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Districts
              </label>
              <p className="text-xs text-muted-foreground">
                {formDistricts.length} selected
              </p>

              {/* Selected districts */}
              {formDistricts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {formDistricts.map((d) => (
                    <Badge
                      key={d}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => toggleDistrict(d)}
                    >
                      {d}
                      <span className="ml-1 text-muted-foreground">x</span>
                    </Badge>
                  ))}
                </div>
              )}

              {/* District search + list */}
              <Input
                value={districtSearch}
                onChange={(e) => setDistrictSearch(e.target.value)}
                placeholder="Search districts..."
                className="mt-2"
              />
              <div className="mt-2 max-h-48 overflow-y-auto rounded-md border border-border">
                {filteredDistricts.length === 0 ? (
                  <p className="p-3 text-center text-xs text-muted-foreground">
                    {districtSearch
                      ? "No matching districts"
                      : "All districts selected"}
                  </p>
                ) : (
                  filteredDistricts.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-accent/50"
                      onClick={() => toggleDistrict(d)}
                    >
                      <span className="text-muted-foreground">+</span>
                      {d}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveZone}
              disabled={isPending || !formName.trim() || formDistricts.length === 0 || !formRate}
            >
              {isPending ? "Saving..." : editingZone ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
