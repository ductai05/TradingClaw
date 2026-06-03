import { ImagePlus, Upload } from "lucide-react"
import type { ChangeEvent, DragEvent } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { validateAvatarFile } from "../onboarding-schema"

interface AvatarUploadStepProps {
  error?: string
  fileName: string
  previewUrl: string
  onAvatarAccepted: (previewUrl: string, fileName: string) => void
  onAvatarError: (message: string) => void
  onSkip: () => void
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error("Unable to read avatar."))
    reader.readAsDataURL(file)
  })
}

export function AvatarUploadStep({
  error,
  fileName,
  onAvatarAccepted,
  onAvatarError,
  onSkip,
  previewUrl,
}: AvatarUploadStepProps) {
  async function acceptFile(file: File | undefined) {
    if (!file) return
    const validationError = validateAvatarFile(file)
    if (validationError) {
      onAvatarError(validationError)
      return
    }

    try {
      onAvatarAccepted(await readFileAsDataUrl(file), file.name)
    } catch {
      onAvatarError("Unable to preview this image.")
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    void acceptFile(event.target.files?.[0])
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    void acceptFile(event.dataTransfer.files[0])
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <h2 className="text-xl font-semibold tracking-normal">Add an avatar</h2>
        <p className="text-sm text-muted-foreground">This step is optional.</p>
      </div>
      <div
        className="flex min-h-52 flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border bg-background/55 p-5 text-center transition-colors hover:bg-background/75"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-border bg-muted/60">
          {previewUrl ? (
            <img src={previewUrl} alt="Avatar preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <div className="grid gap-1">
          <Label
            htmlFor="onboarding-avatar"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors hover:bg-muted"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Choose avatar
          </Label>
          <input
            id="onboarding-avatar"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleChange}
          />
          <p className="text-xs text-muted-foreground">
            {fileName || "PNG, JPG, or WebP up to 2 MB"}
          </p>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex justify-start">
        <Button type="button" variant="outline" onClick={onSkip}>
          Skip avatar
        </Button>
      </div>
    </div>
  )
}
