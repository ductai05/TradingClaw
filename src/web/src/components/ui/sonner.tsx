import { Toaster as SonnerToaster, type ToasterProps } from "sonner"

function Toaster(props: ToasterProps) {
  return <SonnerToaster richColors closeButton position="top-right" {...props} />
}

export { Toaster }
