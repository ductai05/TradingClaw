import { Search, SlidersHorizontal, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface FilterOption {
  label: string
  value: string
}

export interface FilterDefinition {
  label: string
  onChange: (value: string) => void
  options: FilterOption[]
  value: string
}

interface SearchDefinition {
  label: string
  onChange: (value: string) => void
  placeholder?: string
  value: string
}

interface FilterBarProps {
  className?: string
  filters?: FilterDefinition[]
  onClear?: () => void
  search?: SearchDefinition
}

export function FilterBar({ className, filters = [], onClear, search }: FilterBarProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-background/70 p-3 shadow-sm backdrop-blur",
        className,
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        {search ? (
          <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-medium text-muted-foreground">
            <span>{search.label}</span>
            <span className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label={search.label}
                className="h-9 pl-8"
                onChange={(event) => search.onChange(event.target.value)}
                placeholder={search.placeholder}
                value={search.value}
              />
            </span>
          </label>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          {filters.map((filter) => (
            <label className="grid min-w-36 gap-1.5 text-xs font-medium text-muted-foreground" key={filter.label}>
              <span>{filter.label}</span>
              <select
                aria-label={filter.label}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                onChange={(event) => filter.onChange(event.target.value)}
                value={filter.value}
              >
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        {onClear ? (
          <Button className="h-9 w-full gap-2 sm:w-fit lg:ml-auto" onClick={onClear} type="button" variant="outline">
            <X className="h-4 w-4" aria-hidden="true" />
            Clear filters
          </Button>
        ) : (
          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
          </div>
        )}
      </div>
    </div>
  )
}
