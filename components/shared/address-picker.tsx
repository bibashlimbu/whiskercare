"use client"

import { useEffect, useState } from "react"
import { MapPinIcon, PlusIcon } from "lucide-react"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { getAddresses, type SavedAddress } from "@/actions/addresses"
import { getActiveFieldSet } from "@/lib/addresses/field-sets"

type Props = {
  isLoggedIn: boolean
  onSelectAddress: (fields: Record<string, string>) => void
  saveChecked: boolean
  onSaveChange: (checked: boolean) => void
}

export function AddressPicker({ isLoggedIn, onSelectAddress, saveChecked, onSaveChange }: Props) {
  const [addresses, setAddresses] = useState<SavedAddress[]>([])
  const [loading, setLoading] = useState(isLoggedIn)
  const [selectedId, setSelectedId] = useState<string | null>("new")
  const fieldSet = getActiveFieldSet()

  useEffect(() => {
    if (!isLoggedIn) return
    let cancelled = false
    getAddresses().then((data) => {
      if (cancelled) return
      setAddresses(data)
      setLoading(false)
      const defaultAddr = data.find((a) => a.isDefault)
      if (defaultAddr) {
        setSelectedId(defaultAddr.id)
        onSelectAddress(defaultAddr.fields)
      }
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn])

  function handleSelect(id: string) {
    setSelectedId(id)
    if (id === "new") {
      onSelectAddress({})
      onSaveChange(true)
    } else {
      const addr = addresses.find((a) => a.id === id)
      if (addr) {
        onSelectAddress(addr.fields)
        onSaveChange(false)
      }
    }
  }

  if (!isLoggedIn) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <MapPinIcon className="size-4 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">Saved Addresses</span>
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading saved addresses...</p>
      ) : addresses.length === 0 ? (
        <p className="text-xs text-muted-foreground">No saved addresses yet.</p>
      ) : (
        <RadioGroup value={selectedId ?? "new"} onValueChange={handleSelect} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/50 has-checked:border-primary has-checked:bg-primary/5"
              >
                <RadioGroupItem value={addr.id} className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  {addr.label && (
                    <p className="text-sm font-medium text-foreground">{addr.label}</p>
                  )}
                  <div className="mt-0.5 grid grid-cols-2 gap-x-2 gap-y-0.5">
                    {fieldSet
                      .filter((f) => f.name !== "label" && addr.fields[f.name])
                      .map((f) => (
                        <p key={f.name} className="text-xs text-muted-foreground">
                          {addr.fields[f.name]}
                        </p>
                      ))}
                  </div>
                  {addr.isDefault && (
                    <span className="mt-1 inline-block text-[10px] font-medium text-primary">
                      Default
                    </span>
                  )}
                </div>
              </label>
            ))}
          </div>
          <label
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border p-3 transition-colors hover:bg-accent/50 has-checked:border-primary has-checked:bg-primary/5"
          >
            <RadioGroupItem value="new" />
            <div className="flex items-center gap-2">
              <PlusIcon className="size-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Use a new address</span>
            </div>
          </label>
        </RadioGroup>
      )}

      {selectedId === "new" && (
        <div className="flex items-center gap-3 pt-1">
          <Switch
            size="sm"
            checked={saveChecked}
            onCheckedChange={onSaveChange}
          />
          <span className="text-sm text-muted-foreground">
            Save this address for next time
          </span>
        </div>
      )}
    </div>
  )
}
