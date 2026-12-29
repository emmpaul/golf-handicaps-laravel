import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// Pastille d'état du design (spec visual-theme « Pastilles d'état », D5) : Geist Mono 500,
// 10 px, capitales, rayon 999 px, texte de la couleur de l'état sur cette couleur à 15 %. Un état
// neutre (`default`) prend le texte `ink-2` sur `surface-3`. La casse du DOM reste celle du texte
// passé (D2). Un changement d'état fond les deux couleurs en 300 ms.
const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-pill px-2 font-mono text-caption whitespace-nowrap uppercase transition-[background-color,color] duration-(--dur-swap) ease-[ease] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring",
  {
    variants: {
      variant: {
        default: "bg-surface-3 text-ink-2",
        accent: "bg-accent/15 text-accent",
        destructive: "bg-signal/15 text-signal",
        info: "bg-info/15 text-info",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge }
