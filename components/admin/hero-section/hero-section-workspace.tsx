"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpDownIcon, PlusIcon, Settings2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  createHeroCarouselSlide,
  deleteHeroCarouselSlide,
  reorderHeroCarouselSlides,
  updateHeroCarouselSettings,
  updateHeroCarouselSlide,
} from "@/actions/hero-carousel"
import { HeroSlideEditor } from "./hero-slide-editor"
import { HeroSlideList } from "./hero-slide-list"
import { HeroSlidePreview } from "./hero-slide-preview"
import type { HeroSlide, HeroCarouselSettings } from "@/types"
import {
  HeroCarouselSettingsDialog,
} from "./hero-carousel-settings-dialog"
import { HeroSlideReorderDialog } from "./hero-slide-reorder-dialog"

const createEmptySlide = (): HeroSlide => ({
  id: "",
  title: "",
  subtitle: "",
  status: "draft",
  publishAt: null,
  order: 1,
  href: "",
  desktopImage: "",
  mobileImage: "",
  eyebrow: "",
  ctaLabel: "",
})

type HeroSectionWorkspaceProps = {
  slides?: HeroSlide[]
  settings?: HeroCarouselSettings
}

export function HeroSectionWorkspace({ slides = [], settings }: HeroSectionWorkspaceProps) {
  const router = useRouter()
  const [activeSlideId, setActiveSlideId] = useState(slides[0]?.id ?? "")
  const [currentSlides, setCurrentSlides] = useState(slides)
  const [reorderSlides, setReorderSlides] = useState(slides)
  const [draft, setDraft] = useState<HeroSlide>(slides[0] ?? createEmptySlide())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reorderOpen, setReorderOpen] = useState(false)
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop")
  const [carouselSettings, setCarouselSettings] = useState<HeroCarouselSettings>(
    settings ?? {
      autoplay: true,
      loop: true,
      showArrows: true,
      showDots: true,
      intervalMs: 5000,
    }
  )
  const [isPending, startTransition] = useTransition()

  const updateDraft = (field: keyof HeroSlide, value: string) => {
    setDraft((current) => ({
      ...current,
      [field]: field === "publishAt" && value === "" ? null : value,
    }))
  }

  const handleSelectSlide = (slideId: string) => {
    const nextSlide = currentSlides.find((slide) => slide.id === slideId) ?? currentSlides[0] ?? createEmptySlide()
    setActiveSlideId(slideId)
    setDraft(nextSlide)
  }

  const syncSlides = (nextSlides: HeroSlide[], nextActiveId?: string) => {
    setCurrentSlides(nextSlides)

    if (nextActiveId) {
      setActiveSlideId(nextActiveId)
      setDraft(nextSlides.find((slide) => slide.id === nextActiveId) ?? nextSlides[0] ?? createEmptySlide())
      return
    }

    const fallback = nextSlides[0]
    setActiveSlideId(fallback?.id ?? "")
    setDraft(fallback ?? createEmptySlide())
  }

  const handleSave = () => {
    const previousDraft = draft
    const previousSlides = currentSlides
    startTransition(async () => {
      const result = await updateHeroCarouselSlide(draft.id, {
        title: draft.title,
        subtitle: draft.subtitle,
        eyebrow: draft.eyebrow,
        ctaLabel: draft.ctaLabel,
        href: draft.href,
        desktopImage: draft.desktopImage,
        mobileImage: draft.mobileImage,
        status: draft.status,
        publishAt: draft.publishAt,
        sortOrder: draft.order,
      })
      if (!result.success) {
        setDraft(previousDraft)
        setCurrentSlides(previousSlides)
        toast.error(result.message)
        return
      }
      setCurrentSlides((slides) =>
        slides.map((slide) => (slide.id === draft.id ? { ...draft } : slide))
      )
      toast.success("Slide saved")
    })
  }

  const handleDuplicate = () => {
    const previousSlides = currentSlides
    const previousDraft = draft
    startTransition(async () => {
      const result = await createHeroCarouselSlide({
        title: `${draft.title} copy`,
        subtitle: draft.subtitle,
        eyebrow: draft.eyebrow,
        ctaLabel: draft.ctaLabel,
        href: draft.href,
        desktopImage: draft.desktopImage,
        mobileImage: draft.mobileImage,
        status: "draft",
        publishAt: null,
        sortOrder: draft.order + 1,
      })
      if (!result.success) {
        setCurrentSlides(previousSlides)
        setDraft(previousDraft)
        toast.error(result.message)
        return
      }

      const insertIndex = Math.min(draft.order, currentSlides.length)
      const nextSlides = [
        ...currentSlides.slice(0, insertIndex),
        {
          ...draft,
          id: result.item.id,
          status: "draft",
          publishAt: null,
          order: draft.order + 1,
        } satisfies HeroSlide,
        ...currentSlides.slice(insertIndex),
      ].map((slide, index) => ({ ...slide, order: index + 1 }))
      syncSlides(nextSlides, result.item.id)
      toast.success("Slide duplicated")
    })
  }

  const handleDelete = () => {
    const previousSlides = currentSlides
    const previousDraft = draft
    startTransition(async () => {
      try {
        await deleteHeroCarouselSlide(draft.id)
        const nextSlides = currentSlides.filter((slide) => slide.id !== draft.id)
        syncSlides(nextSlides)
        toast.success("Slide deleted")
      } catch {
        setCurrentSlides(previousSlides)
        setDraft(previousDraft)
        toast.error("Could not delete slide")
      }
    })
  }

  const moveSlide = (direction: "up" | "down") => {
    const currentIndex = currentSlides.findIndex((slide) => slide.id === activeSlideId)
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= currentSlides.length) return

    const previousSlides = currentSlides
    const previousDraft = draft
    const nextSlides = [...currentSlides]
    const [moved] = nextSlides.splice(currentIndex, 1)
    nextSlides.splice(targetIndex, 0, moved)
    const reordered = nextSlides.map((slide, index) => ({ ...slide, order: index + 1 }))
    syncSlides(reordered, reordered[targetIndex].id)

    startTransition(async () => {
      try {
        await reorderHeroCarouselSlides(reordered.map((slide) => slide.id))
        toast.success("Slide order updated")
      } catch {
        setCurrentSlides(previousSlides)
        setDraft(previousDraft)
        toast.error("Could not reorder slides")
      }
    })
  }

  const handleNewSlide = () => {
    const previousSlides = currentSlides
    const previousDraft = draft
    startTransition(async () => {
      const result = await createHeroCarouselSlide({
        title: "New slide",
        subtitle: "Write a short campaign message here.",
        eyebrow: "Featured",
        ctaLabel: "Learn more",
        href: "/shop",
        desktopImage: "/herobg/herobg-1.webp",
        mobileImage: "/herobg/herobgmob-1.webp",
        status: "draft",
        publishAt: null,
      })
      if (!result.success) {
        setCurrentSlides(previousSlides)
        setDraft(previousDraft)
        toast.error(result.message)
        return
      }
      const nextSlides = [
        ...currentSlides,
        {
          id: result.item.id,
          title: result.item.title,
          subtitle: result.item.subtitle,
          status: "draft",
          publishAt: null,
          order: result.item.sortOrder,
          href: result.item.href,
          desktopImage: result.item.desktopImage,
          mobileImage: result.item.mobileImage,
          eyebrow: result.item.eyebrow,
          ctaLabel: result.item.ctaLabel,
        } satisfies HeroSlide,
      ]
      syncSlides(nextSlides, result.item.id)
      toast.success("Slide created")
    })
  }

  const applySettings = (nextSettings: HeroCarouselSettings) => {
    const previousSettings = carouselSettings
    startTransition(async () => {
      try {
        setCarouselSettings(nextSettings)
        await updateHeroCarouselSettings(nextSettings)
        toast.success("Carousel settings updated")
        router.refresh()
      } catch {
        setCarouselSettings(previousSettings)
        toast.error("Could not update carousel settings")
      }
    })
  }

  const openReorder = () => {
    setReorderSlides(currentSlides)
    setReorderOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Hero section</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage the storefront carousel from one place, with a list of slides, an editor, and a preview that mirrors the public layout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setSettingsOpen(true)} disabled={isPending}>
            <Settings2Icon data-icon="inline-start" />
            Carousel settings
          </Button>
          <Button variant="outline" onClick={openReorder} disabled={isPending}>
            <ArrowUpDownIcon data-icon="inline-start" />
            Reorder slides
          </Button>
          <Button onClick={handleNewSlide} disabled={isPending}>
            <PlusIcon data-icon="inline-start" />
            New slide
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader className="border-b border-border">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Slides</CardTitle>
                <p className="text-sm text-muted-foreground">Reorder, select, and manage visibility.</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 p-4">
            <HeroSlideList slides={currentSlides} activeSlideId={activeSlideId} onSelectSlide={handleSelectSlide} />
            <Separator />
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg border border-border p-3">
                <p className="text-muted-foreground">Published</p>
                <p className="mt-1 font-semibold text-foreground">{currentSlides.filter((slide) => slide.status === "published").length}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-muted-foreground">Scheduled</p>
                <p className="mt-1 font-semibold text-foreground">{currentSlides.filter((slide) => slide.status === "scheduled").length}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-muted-foreground">Draft</p>
                <p className="mt-1 font-semibold text-foreground">{currentSlides.filter((slide) => slide.status === "draft").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <HeroSlideEditor
            slide={draft}
            onChange={updateDraft}
            onSave={handleSave}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onMoveUp={() => moveSlide("up")}
            onMoveDown={() => moveSlide("down")}
            canMoveUp={currentSlides.findIndex((slide) => slide.id === activeSlideId) > 0}
            canMoveDown={currentSlides.findIndex((slide) => slide.id === activeSlideId) < currentSlides.length - 1}
          />
          <HeroSlidePreview
            slide={draft}
            settings={carouselSettings}
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
          />
        </div>
      </div>

      <HeroCarouselSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        value={carouselSettings}
        onChange={setCarouselSettings}
        onApply={applySettings}
      />

      <HeroSlideReorderDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        slides={reorderSlides}
        onChange={setReorderSlides}
        onSave={() => {
          const nextSlides = reorderSlides
          syncSlides(nextSlides, nextSlides.find((slide) => slide.id === activeSlideId)?.id ?? nextSlides[0]?.id)

          startTransition(async () => {
            try {
              await reorderHeroCarouselSlides(nextSlides.map((slide) => slide.id))
              toast.success("Slide order updated")
            } catch {
              toast.error("Could not reorder slides")
            }
          })
        }}
      />
    </div>
  )
}
