import { Fragment } from "react"
import { Link, useLocation } from "react-router-dom"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

function labelForSegment(segment: string) {
  return segment
    .replaceAll("-", " ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (value) => value.toUpperCase())
}

export function AppBreadcrumbs() {
  const location = useLocation()
  const segments = location.pathname.split("/").filter(Boolean)

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          {segments.length === 0 ? (
            <span className="font-medium text-foreground">Dashboard</span>
          ) : (
            <Link className="transition hover:text-foreground" to="/">
              Dashboard
            </Link>
          )}
        </BreadcrumbItem>
        {segments.map((segment, index) => {
          const to = `/${segments.slice(0, index + 1).join("/")}`
          const current = index === segments.length - 1
          return (
            <Fragment key={to}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {current ? (
                  <span className="font-medium text-foreground">{labelForSegment(segment)}</span>
                ) : (
                  <Link className="transition hover:text-foreground" to={to}>
                    {labelForSegment(segment)}
                  </Link>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
