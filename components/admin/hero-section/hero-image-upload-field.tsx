"use client"

import { ImageUploadField } from "@/components/admin/image-upload-field"
import { uploadHeroCarouselImage } from "@/actions/hero-carousel"

type HeroImageUploadFieldProps = {
  label: string
  value: string
  subfolder: string
  onChange: (value: string) => void
}

export function HeroImageUploadField({
  label,
  value,
  subfolder,
  onChange,
}: HeroImageUploadFieldProps) {
  return (
    <ImageUploadField
      label={label}
      value={value}
      subfolder={subfolder}
      uploadAction={uploadHeroCarouselImage}
      onChange={onChange}
    />
  )
}
