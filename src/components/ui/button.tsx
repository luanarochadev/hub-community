import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/* Variantes ajustadas ao Group Design System:
   default = primário (azul) · outline = "fantasma" · ghost = "discreto" (texto azul)
   destructive = perigo (laranja-500 sólido) · hero = fantasma sobre fundo escuro */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[10px] border border-transparent bg-clip-padding text-sm font-bold whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-azul-escuro",
        outline: "border-border bg-card text-foreground hover:border-cinza-200 hover:bg-palido",
        secondary: "bg-secondary text-secondary-foreground hover:bg-cinza-200/60",
        ghost: "text-primary hover:bg-primary/7",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        hero: "border-white/18 bg-white/8 text-white hover:bg-white/14",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-10 gap-2 px-4 py-2",
        xs: "min-h-[30px] gap-1 rounded-[7px] px-[9px] py-[3px] text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "min-h-[34px] gap-1.5 rounded-lg px-[11px] py-[5px] text-[13px]",
        lg: "min-h-11 gap-2 px-5",
        icon: "size-9 rounded-[9px] border-border bg-card hover:border-cinza-200",
        "icon-sm": "size-[30px] rounded-lg border-border bg-card hover:border-cinza-200",
      },
    },
    compoundVariants: [{ variant: "ghost", size: "default", className: "px-2.5 py-1.5" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
