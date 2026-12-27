"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export function PopoverContent({ className, align = "center", sideOffset = 8, ...props }: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn("z-[120] w-72 rounded-xl border border-border-strong bg-surface-2 p-4 text-foreground shadow-2xl outline-none data-[state=open]:animate-[popover-in_.14s_ease-out]", className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
