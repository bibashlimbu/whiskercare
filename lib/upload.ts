import { writeFile, mkdir, unlink } from "fs/promises"
import path from "path"
import { BASE_UPLOAD_DIR } from "@/constants"

export async function deleteImageFile(url: string) {
  const safeUrl = url.trim().replace(/\\/g, "/")
  if (!safeUrl.startsWith("/upload/")) return

  const publicDir = path.resolve(process.cwd(), "public")
  const uploadDir = path.resolve(publicDir, "upload")
  const filepath = path.resolve(publicDir, safeUrl.replace(/^\/+/, ""))

  if (!filepath.startsWith(uploadDir + path.sep) && filepath !== uploadDir) {
    return
  }

  await unlink(filepath).catch(() => {})
}

const allowedMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"])

function sanitizeSubfolder(subfolder: string) {
  const normalized = subfolder.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")
  if (!/^[a-z0-9/_-]+$/i.test(normalized)) {
    throw new Error("Invalid upload folder")
  }

  const segments = normalized.split("/").filter(Boolean)
  if (segments.some((segment) => segment === "." || segment === "..")) {
    throw new Error("Invalid upload folder")
  }

  return segments.join("/")
}

function detectImageExtension(bytes: Uint8Array, mimeType: string) {
  if (
    mimeType === "image/png" &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return ".png"
  }

  if (mimeType === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    return ".jpg"
  }

  if (
    mimeType === "image/webp" &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return ".webp"
  }

  throw new Error("File content does not match the declared image type")
}

export async function uploadImage(
  file: File,
  oldPath: string | null,
  subfolder: string,
) {
  try {
    if (!file || file.size === 0) {
      return { success: false as const, error: "No file provided" }
    }

    if (!allowedMimeTypes.has(file.type)) {
      return { success: false as const, error: "Only PNG, JPG, and WebP images are allowed" }
    }

    if (file.size > 5 * 1024 * 1024) {
      return { success: false as const, error: "File exceeds 5MB limit" }
    }

    const safeSubfolder = sanitizeSubfolder(subfolder)
    const uploadRoot = path.resolve(process.cwd(), BASE_UPLOAD_DIR)
    const uploadDir = path.resolve(uploadRoot, safeSubfolder)
    if (!uploadDir.startsWith(uploadRoot)) {
      throw new Error("Invalid upload folder")
    }

    await mkdir(uploadDir, { recursive: true })

    const bytes = new Uint8Array(await file.arrayBuffer())
    const ext = detectImageExtension(bytes, file.type)
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`
    const filepath = path.resolve(uploadDir, filename)
    if (!filepath.startsWith(uploadDir)) {
      throw new Error("Invalid upload path")
    }

    const publicUrl = `/upload/${safeSubfolder}/${filename}`

    await writeFile(filepath, Buffer.from(bytes))

    if (oldPath) {
      const safeOldPath = oldPath.trim().replace(/\\/g, "/")
      if (safeOldPath.startsWith(`/upload/${safeSubfolder}/`)) {
        const publicDir = path.resolve(process.cwd(), "public")
        const oldFilepath = path.resolve(publicDir, safeOldPath.replace(/^\/+/, ""))
        if (!path.relative(publicDir, oldFilepath).startsWith("..")) {
          await unlink(oldFilepath).catch(() => {})
        }
      }
    }

    return { success: true as const, url: publicUrl }
  } catch (error) {
    return { success: false as const, error: String(error) }
  }
}
