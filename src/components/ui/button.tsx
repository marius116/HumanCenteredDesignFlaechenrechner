import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.18),0_8px_20px_-10px_oklch(0.2_0.01_265/0.6)] hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-black/10 bg-white/60 shadow-[inset_0_1px_0_oklch(1_0_0/0.9),0_1px_2px_oklch(0.25_0.02_265/0.06)] backdrop-blur-md hover:bg-white/85",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-black/5",
        link: "text-primary underline-offset-4 hover:underline",
        signal:
          "bg-signal text-signal-foreground font-semibold shadow-[inset_0_1px_0_oklch(1_0_0/0.3),0_10px_24px_-12px_var(--signal)] hover:bg-signal/90 active:translate-y-px",
        /** Glasfläche, z. B. „Neue Fläche hinzufügen“. */
        sand: "glass font-semibold text-foreground hover:bg-white/80",
        quiet: "text-muted-foreground hover:bg-black/5 hover:text-foreground",
      },
      size: {
        default: "h-9 rounded-full px-4 py-2",
        sm: "h-8 rounded-full px-3 text-xs",
        lg: "h-10 rounded-full px-8",
        icon: "h-9 w-9 rounded-full",
        xl: "h-14 rounded-2xl px-6 text-base [&_svg]:size-5",
        touch: "h-12 rounded-full px-4 text-base [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
