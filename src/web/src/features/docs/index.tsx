import { ArrowLeft, BookOpen, Brain, KeyRound, ShieldCheck, Siren } from "lucide-react"
import { Link } from "react-router-dom"

import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

import termsMarkdown from "../../../../../docs/tradingclaw-terms.md?raw"
import tutorialMarkdown from "../../../../../docs/tradingclaw-tutorial.md?raw"

type MarkdownBlock =
  | { type: "heading"; depth: number; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }

const quickLinks = [
  { href: "#policy", label: "Policy", icon: ShieldCheck },
  { href: "#getting-started", label: "Getting started", icon: BookOpen },
  { href: "#credentials", label: "Credentials", icon: KeyRound },
  { href: "#trading-safety", label: "Trading safety", icon: Siren },
  { href: "#ai-ml", label: "AI and ML", icon: Brain },
]

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function parseMarkdown(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  const lines = markdown.split(/\r?\n/)
  let paragraph: string[] = []
  let listItems: string[] = []

  function flushParagraph() {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") })
      paragraph = []
    }
  }

  function flushList() {
    if (listItems.length > 0) {
      blocks.push({ type: "list", items: listItems })
      listItems = []
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({
        type: "heading",
        depth: heading[1].length,
        text: heading[2],
        id: slugify(heading[2]),
      })
      continue
    }

    if (trimmed.startsWith("- ")) {
      flushParagraph()
      listItems.push(trimmed.slice(2))
      continue
    }

    flushList()
    paragraph.push(trimmed)
  }

  flushParagraph()
  flushList()
  return blocks
}

const markdownBlocks = parseMarkdown(`${termsMarkdown}\n\n${tutorialMarkdown}`)

function MarkdownContent() {
  return (
    <div className="grid gap-5">
      {markdownBlocks.map((block, index) => {
        if (block.type === "heading") {
          const HeadingTag = block.depth === 1 ? "h1" : block.depth === 2 ? "h2" : "h3"
          return (
            <HeadingTag
              key={`${block.id}-${index}`}
              id={block.id}
              className={cn(
                "scroll-mt-8 tracking-tight",
                block.depth === 1 && "text-3xl font-semibold text-white",
                block.depth === 2 && "pt-4 text-xl font-semibold text-white",
                block.depth === 3 && "text-base font-semibold text-emerald-200",
              )}
            >
              {block.text}
            </HeadingTag>
          )
        }

        if (block.type === "list") {
          return (
            <ul key={`list-${index}`} className="grid gap-2 pl-5 text-sm leading-6 text-slate-300">
              {block.items.map((item) => (
                <li key={item} className="list-disc">
                  {item}
                </li>
              ))}
            </ul>
          )
        }

        return (
          <p key={`paragraph-${index}`} className="text-sm leading-7 text-slate-300">
            {block.text}
          </p>
        )
      })}
    </div>
  )
}

export default function DocsPage() {
  return (
    <main className="min-h-dvh bg-slate-950 text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 md:px-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-6 lg:h-fit">
          <div className="grid gap-4 rounded-lg border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-black/30 backdrop-blur">
            <div>
              <Badge className="border-emerald-300/30 bg-emerald-300/10 text-emerald-200">
                TradingClaw Docs
              </Badge>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight">Policy and tutorial</h1>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Public guidance for account setup, credential handling, trading safety, and AI usage.
              </p>
            </div>
            <nav className="grid gap-1" aria-label="Documentation sections">
              {quickLinks.map(({ href, icon: Icon, label }) => (
                <a
                  key={href}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-300 outline-none hover:bg-white/10 hover:text-white focus-visible:focus-premium"
                  href={href}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </a>
              ))}
            </nav>
            <Link
              className={cn(
                buttonVariants(),
                "w-fit bg-emerald-300 text-slate-950 hover:bg-emerald-200",
              )}
              to="/login"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </aside>

        <article className="rounded-lg border border-white/10 bg-white/[0.05] p-5 shadow-2xl shadow-black/30 backdrop-blur md:p-7">
          <MarkdownContent />
        </article>
      </div>
    </main>
  )
}
