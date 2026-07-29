"use client"

import { useRef, useTransition, type ChangeEvent } from "react"
import { ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { deleteUploadedFile, uploadImageAction } from "@/actions/upload"
import Image from "next/image"

const MAX_IMAGES = 5

type Props = {
  value: string[]
  onChange: (urls: string[]) => void
  disabled?: boolean
}

export function ReviewImageUpload({ value, onChange, disabled }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  const canAddMore = value.length < MAX_IMAGES

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (value.length >= MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`)
      e.target.value = ""
      return
    }

    startTransition(async () => {
      try {
        const result = await uploadImageAction(file, null, "reviews")
        if (!result.success) {
          toast.error(result.error)
          return
        }
        onChange([...value, result.url])
      } catch {
        toast.error("Failed to upload image")
      } finally {
        e.target.value = ""
      }
    })
  }

  function handleRemove(index: number) {
    const urlToRemove = value[index]
    const next = value.filter((_, i) => i !== index)
    onChange(next)
    if (urlToRemove) {
      startTransition(() => deleteUploadedFile(urlToRemove))
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-medium text-muted-foreground">
        Photos (optional) — {value.length}/{MAX_IMAGES}
      </label>
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div
            key={url}
            className="group relative size-20 overflow-hidden rounded-lg border border-border"
          >
            <Image
              src={url}
              alt={`Review photo ${i + 1}`}
              fill
              sizes="80px"
              className="object-cover"
            />
            <button
              type="button"
              disabled={disabled || isPending}
              onClick={() => handleRemove(i)}
              className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-foreground/80 text-background opacity-0 transition-opacity group-hover:opacity-100"
            >
              <XIcon className="size-3" />
            </button>
          </div>
        ))}
        {canAddMore && (
          <button
            type="button"
            disabled={disabled || isPending}
            onClick={() => fileInputRef.current?.click()}
            className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
          >
            {isPending ? (
              <Loader2Icon className="size-5 animate-spin" />
            ) : (
              <ImagePlusIcon className="size-5" />
            )}
            <span className="text-[10px]">Add</span>
          </button>
        )}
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
