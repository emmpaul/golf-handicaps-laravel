import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cn } from "@/lib/utils"

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  className,
  align,
  sideOffset = 4,
  collisionPadding,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "sideOffset" | "collisionPadding"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className="isolate z-(--z-dropdown)"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            // S'ouvre depuis son déclencheur en 250 ms, se ferme en 150 ms. Une transition, pas des
            // images clés : fermé pendant l'ouverture, il repart de son état du moment.
            "z-50 flex w-72 origin-(--transform-origin) flex-col gap-2.5 rounded-14 border border-rule bg-surface-1 p-2.5 text-body-13 text-ink shadow-float outline-hidden transition-[opacity,scale] duration-(--dur-fade) ease-design data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-(--dur-press) data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100 motion-reduce:data-starting-style:opacity-100",
            className
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

export { Popover, PopoverContent, PopoverTrigger }
