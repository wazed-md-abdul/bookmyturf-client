"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { cn } from "@/lib/utils";

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 transition-colors hover:border-[#c8ff4d]/50 focus:outline-none focus:border-[#c8ff4d] data-[state=open]:border-[#c8ff4d] disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 cursor-pointer",
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <span
        aria-hidden="true"
        className="inline-block h-2 w-2 shrink-0 rotate-45 border-b-[1.8px] border-r-[1.8px] border-[#8da397] -mt-1 transition-transform"
      />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      sideOffset={6}
      className={cn(
        "relative z-50 max-h-80 min-w-[8rem] overflow-hidden rounded-2xl border border-[#1d2f27] bg-[#0c1713] text-[#eef5ef] shadow-[0_18px_50px_rgba(0,0,0,0.85)]",
        position === "popper" &&
          "w-full min-w-[var(--radix-select-trigger-width)]",
        className
      )}
      {...props}
    >
      <SelectPrimitive.Viewport className="p-1.5">
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full select-none items-center rounded-xl py-2.5 pl-3.5 pr-8 text-sm font-medium text-[#eef5ef] outline-none transition-colors cursor-pointer focus:bg-[#c8ff4d]/15 focus:text-[#c8ff4d] data-[state=checked]:bg-[#c8ff4d] data-[state=checked]:text-[#081200] data-[state=checked]:font-bold data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute right-3 flex h-2 w-2 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <span className="block h-1.5 w-1.5 rounded-full bg-[#081200]" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
};
