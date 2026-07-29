"use client"

import { useRef, useState, useTransition, type ChangeEvent } from "react"
import { ImagePlusIcon, Loader2Icon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { deleteUploadedFile } from "@/actions/upload"

export type UploadAction = (
  file: File,
  oldPath: string | null,
  subfolder: string,
) => Promise<{ success: true; url: string } | { success: false; error: string }>

type ImageUploadFieldProps = {
  label: string
  value: string
  subfolder: string
  uploadAction: UploadAction
  onChange: (value: string) => void
}

export function ImageUploadField({
  label,
  value,
  subfolder,
  uploadAction,
  onChange,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [selectedFileName, setSelectedFileName] = useState("")

  const handlePickFile = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setSelectedFileName(file.name)

    startTransition(async () => {
      try {
        const result = await uploadAction(file, value || null, subfolder)

        if (!result.success) {
          toast.error(result.error)
          return
        }

        onChange(result.url)
        toast.success(`${label} updated`)
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : `Could not upload ${label.toLowerCase()}`,
        )
      } finally {
        event.target.value = ""
        setSelectedFileName("")
      }
    })
  }

  const clearValue = () => {
    const oldUrl = value
    onChange("")
    if (oldUrl) {
      startTransition(() => deleteUploadedFile(oldUrl))
    }
    toast.success(`${label} cleared`)
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
        <ImagePlusIcon className="size-4 text-muted-foreground" />
        {label}
      </span>
      <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handlePickFile}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <ImagePlusIcon data-icon="inline-start" />
            )}
            Upload image
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={clearValue}
            disabled={isPending || !value}
          >
            <Trash2Icon data-icon="inline-start" />
            Remove
          </Button>
        </div>
        <Input value={value} readOnly placeholder="No image selected" />
        <div className="text-xs text-muted-foreground">
          {selectedFileName
            ? `Uploading ${selectedFileName}`
            : value || "Choose a new file to replace the current image."}
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  )
}
