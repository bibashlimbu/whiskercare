"use server"

import { deleteImageFile } from "@/lib/upload"

export async function deleteUploadedFile(url: string) {
  await deleteImageFile(url)
}
