import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export interface DataTableColumn<TRow extends { id: string }> {
  align?: "left" | "right" | "center"
  header: string
  key: keyof TRow | string
  render?: (row: TRow) => ReactNode
}

interface DataTableProps<TRow extends { id: string }> {
  ariaLabel: string
  className?: string
  columns: Array<DataTableColumn<TRow>>
  emptyMessage?: string
  onRowClick?: (row: TRow) => void
  rows: TRow[]
}

const alignClass = {
  center: "text-center",
  left: "text-left",
  right: "text-right",
}

export function DataTable<TRow extends { id: string }>({
  ariaLabel,
  className,
  columns,
  emptyMessage = "No records to display",
  onRowClick,
  rows,
}: DataTableProps<TRow>) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-border bg-background/70", className)}>
      <table aria-label={ariaLabel} className="w-full min-w-[640px] border-collapse text-sm">
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            {columns.map((column) => (
              <th className={cn("px-3 py-2 font-medium", alignClass[column.align ?? "left"])} key={String(column.key)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((row) => (
              <tr
                className={cn(
                  "border-t border-border transition-colors",
                  onRowClick && "cursor-pointer hover:bg-muted/40 focus-visible:focus-premium",
                )}
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
              >
                {columns.map((column) => (
                  <td className={cn("px-3 py-3 align-middle", alignClass[column.align ?? "left"])} key={String(column.key)}>
                    {column.render ? column.render(row) : String(row[column.key as keyof TRow] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td className="px-3 py-8 text-center text-muted-foreground" colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
