import * as React from "react"
import { cn } from "@/lib/utils"
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type Locale,
} from "react-day-picker"

import { Button, buttonVariants } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react"

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar bg-surface-1 p-2 [--cell-radius:var(--radius-8)] [--cell-size:--spacing(10)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        className
      )}
      locale={locale}
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString(locale?.code, { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn(
          "relative flex flex-col gap-4 md:flex-row",
          defaultClassNames.months
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav
        ),
        // Sans taille de bouton : les flèches suivent `--cell-size`, comme les jours.
        // À icône seule, elles prennent l'appui des boutons `icon`. Sous 348 px de large,
        // `touch-target` leur garde 44 px de toucher.
        button_previous: cn(
          buttonVariants({ variant: "ghost", size: null }),
          "touch-target size-(--cell-size) rounded-(--cell-radius) p-0 select-none active:not-disabled:not-aria-disabled:scale-92 aria-disabled:text-ink-3",
          defaultClassNames.button_previous
        ),
        button_next: cn(
          buttonVariants({ variant: "ghost", size: null }),
          "touch-target size-(--cell-size) rounded-(--cell-radius) p-0 select-none active:not-disabled:not-aria-disabled:scale-92 aria-disabled:text-ink-3",
          defaultClassNames.button_next
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-label-14",
          defaultClassNames.dropdowns
        ),
        dropdown_root: cn(
          "relative rounded-(--cell-radius)",
          defaultClassNames.dropdown_root
        ),
        // Texte de 16 px : iOS zoome sur une liste plus petite au focus.
        dropdown: cn(
          "absolute inset-0 bg-surface-1 text-body-l opacity-0",
          defaultClassNames.dropdown
        ),
        // Le libellé, que couvre la liste, en fixe la zone de toucher : une case.
        caption_label: cn(
          "flex h-(--cell-size) items-center gap-1 rounded-(--cell-radius) text-label-14 select-none [&>svg]:size-3.5 [&>svg]:text-ink-2",
          defaultClassNames.caption_label
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) font-mono text-caption text-ink-2 uppercase select-none",
          defaultClassNames.weekday
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        day: cn(
          "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius) [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          defaultClassNames.day
        ),
        today: cn(
          "rounded-(--cell-radius) bg-surface-3 text-ink data-[selected=true]:rounded-none",
          defaultClassNames.today
        ),
        outside: cn(
          "text-ink-2 aria-selected:text-ink-2",
          defaultClassNames.outside
        ),
        disabled: cn(
          "*:disabled:text-ink-3",
          defaultClassNames.disabled
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ rootRef, ...props }) => {
          return <div data-slot="calendar" ref={rootRef} {...props} />
        },
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return (
              <ChevronLeftIcon className={cn("size-4", className)} {...props} />
            )
          }

          if (orientation === "right") {
            return (
              <ChevronRightIcon className={cn("size-4", className)} {...props} />
            )
          }

          return (
            <ChevronDownIcon className={cn("size-4", className)} {...props} />
          )
        },
        DayButton: ({ ...props }) => (
          <CalendarDayButton locale={locale} {...props} />
        ),
        ...components,
      }}
      {...props}
    />
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  // Sans taille de bouton : la case suit `--cell-size` seule, à toutes les largeurs
  // (la taille `icon` passe à 44 px sous `md`, ce que `size-auto` n'efface pas à partir de `md`).
  return (
    <Button
      ref={ref}
      variant="ghost"
      size={null}
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={modifiers.selected}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 text-link-13 group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:outline-2 group-data-[focused=true]/day:outline-offset-2 group-data-[focused=true]/day:outline-solid group-data-[focused=true]/day:outline-ring data-[selected-single=true]:bg-ink data-[selected-single=true]:text-bg [&>span]:text-caption-9",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  )
}

export { Calendar }
