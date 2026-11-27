import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Hinweise (z. B. „Fläche 2 entfernt – Rückgängig“) als Liquid-Glass-Kapsel. */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      style={
        {
          "--normal-bg": "oklch(1 0 0 / 0.72)",
          "--normal-border": "oklch(1 0 0 / 0.8)",
          "--normal-text": "var(--foreground)",
          "--border-radius": "1.25rem",
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "group toast font-sans !shadow-[inset_0_1px_0_oklch(1_0_0/0.95),0_16px_40px_-16px_oklch(0.25_0.03_265/0.35)] backdrop-blur-2xl backdrop-saturate-150",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:!rounded-full group-[.toast]:!bg-primary group-[.toast]:!px-3 group-[.toast]:!text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
