import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

const sourceRoot = join(process.cwd(), "src")

function collectRuntimeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    const stat = statSync(path)

    if (stat.isDirectory()) {
      if (entry === "test") return []
      return collectRuntimeFiles(path)
    }

    if (!/\.(ts|tsx)$/.test(entry)) return []
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry)) return []
    return [path]
  })
}

describe("frontend runtime console policy", () => {
  it("does not log raw error objects from runtime source", () => {
    const offenders = collectRuntimeFiles(sourceRoot)
      .filter((file) => readFileSync(file, "utf8").includes("console.error"))
      .map((file) => relative(process.cwd(), file).replace(/\\/g, "/"))

    expect(offenders).toEqual([])
  })
})
