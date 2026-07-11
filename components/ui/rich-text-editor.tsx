"use client"

import { useEffect } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Link from "@tiptap/extension-link"
import {
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  Heading2Icon,
  Heading3Icon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  LinkIcon,
  CodeIcon,
  Undo2Icon,
  Redo2Icon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type RichTextEditorProps = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  className?: string
  editable?: boolean
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
  editable = true,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer nofollow" },
      }),
    ],
    content: value,
    editable,
    autofocus: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: cn(
          "rich-text-content min-h-32 w-full px-3 py-2.5 text-base outline-none md:text-sm",
          "[&_h2]:mt-1 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground",
          "[&_h3]:mt-1 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground",
          "[&_p]:my-1.5 [&_p]:leading-relaxed [&_p]:text-foreground",
          "[&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-foreground",
          "[&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:text-foreground",
          "[&_li]:my-0.5 [&_li]:leading-relaxed",
          "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
          "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-primary/80",
          "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-foreground",
          "[&_pre]:my-2 [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-xs",
          "[&_hr]:my-3 [&_hr]:border-border",
          "[&_strong]:font-semibold [&_strong]:text-foreground",
          "[&_em]:italic",
          "[&_s]:line-through [&_s]:text-muted-foreground",
          "placeholder:text-muted-foreground/60"
        ),
        ...(placeholder ? { "data-placeholder": placeholder } : {}),
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML()
      const next = html === "<p></p>" ? "" : html
      onChange(next)
    },
  })

  useEffect(() => {
    if (!editor) return
    if (editor.isEditable !== editable) {
      editor.setEditable(editable)
    }
  }, [editor, editable])

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    const incoming = value ?? ""
    if (current !== incoming) {
      editor.commands.setContent(incoming)
    }
  }, [editor, value])

  return (
    <div
      data-slot="rich-text-editor"
      className={cn(
        "flex flex-col rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/20",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/20",
        className
      )}
    >
      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="flex-1" />
    </div>
  )
}

type ToolbarProps = {
  editor: ReturnType<typeof useEditor> | null
}

function Toolbar({ editor }: ToolbarProps) {
  if (!editor) return null
  if (!editor.isEditable) return null

  const btn = (active: boolean) =>
    cn(
      "size-7 shrink-0 p-0",
      active && "bg-muted text-foreground hover:bg-muted hover:text-foreground"
    )

  return (
    <div
      data-slot="rich-text-toolbar"
      className="flex flex-wrap items-center gap-0.5 border-b border-border px-1.5 py-1.5"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Bold"
        aria-pressed={editor.isActive("bold")}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={btn(editor.isActive("bold"))}
      >
        <BoldIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Italic"
        aria-pressed={editor.isActive("italic")}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={btn(editor.isActive("italic"))}
      >
        <ItalicIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Strikethrough"
        aria-pressed={editor.isActive("strike")}
        disabled={!editor.can().chain().focus().toggleStrike().run()}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={btn(editor.isActive("strike"))}
      >
        <StrikethroughIcon className="size-3.5" />
      </Button>

      <span aria-hidden className="mx-1 h-4 w-px bg-border" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Heading 2"
        aria-pressed={editor.isActive("heading", { level: 2 })}
        disabled={!editor.can().chain().focus().toggleHeading({ level: 2 }).run()}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={btn(editor.isActive("heading", { level: 2 }))}
      >
        <Heading2Icon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Heading 3"
        aria-pressed={editor.isActive("heading", { level: 3 })}
        disabled={!editor.can().chain().focus().toggleHeading({ level: 3 }).run()}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        className={btn(editor.isActive("heading", { level: 3 }))}
      >
        <Heading3Icon className="size-3.5" />
      </Button>

      <span aria-hidden className="mx-1 h-4 w-px bg-border" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Bullet list"
        aria-pressed={editor.isActive("bulletList")}
        disabled={!editor.can().chain().focus().toggleBulletList().run()}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={btn(editor.isActive("bulletList"))}
      >
        <ListIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Ordered list"
        aria-pressed={editor.isActive("orderedList")}
        disabled={!editor.can().chain().focus().toggleOrderedList().run()}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={btn(editor.isActive("orderedList"))}
      >
        <ListOrderedIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Blockquote"
        aria-pressed={editor.isActive("blockquote")}
        disabled={!editor.can().chain().focus().toggleBlockquote().run()}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={btn(editor.isActive("blockquote"))}
      >
        <QuoteIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Code block"
        aria-pressed={editor.isActive("codeBlock")}
        disabled={!editor.can().chain().focus().toggleCodeBlock().run()}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        className={btn(editor.isActive("codeBlock"))}
      >
        <CodeIcon className="size-3.5" />
      </Button>

      <span aria-hidden className="mx-1 h-4 w-px bg-border" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Link"
        aria-pressed={editor.isActive("link")}
        onClick={() => {
          const prev = editor.getAttributes("link").href
          const url = typeof window !== "undefined" ? window.prompt("Link URL", prev ?? "https://") : null
          if (url === null) return
          if (url === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run()
            return
          }
          editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
        }}
        className={btn(editor.isActive("link"))}
      >
        <LinkIcon className="size-3.5" />
      </Button>

      <span aria-hidden className="mx-1 h-4 w-px bg-border" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Undo"
        disabled={!editor.can().chain().focus().undo().run()}
        onClick={() => editor.chain().focus().undo().run()}
        className="size-7 shrink-0 p-0"
      >
        <Undo2Icon className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Redo"
        disabled={!editor.can().chain().focus().redo().run()}
        onClick={() => editor.chain().focus().redo().run()}
        className="size-7 shrink-0 p-0"
      >
        <Redo2Icon className="size-3.5" />
      </Button>
    </div>
  )
}
