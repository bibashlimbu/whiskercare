"use server"

import { uploadImage, deleteImageFile } from "@/lib/upload"

export async function deleteUploadedFile(url: string) {
  await deleteImageFile(url)
}

export async function uploadImageAction(file: File, oldPath: string | null, subfolder: string) {
  return uploadImage(file, oldPath, subfolder)
}
