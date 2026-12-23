import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8ff4d]",
  {
    variants: {
      variant: {
        default:
          "bg-[#c8ff4d] text-[#081200] font-bold hover:brightness-95 shadow-[0_0_20px_rgba(200,255,77,0.18)]",
        outline:
          "border border-[#1d2f27] bg-[#050b09] text-[#eef5ef] hover:border-[#c8ff4d] hover:text-[#c8ff4d]",
        destructive:
          "border border-red-400/45 bg-red-500/15 text-red-200 hover:bg-red-500/25",
        ghost:
          "text-[#8da397] hover:text-[#eef5ef] hover:bg-[#10201a]",
        flood:
          "bg-[#fff4cf] text-[#171300] font-bold hover:brightness-95",
      },
      size: {
        default: "h-10 px-6 py-2",
        sm: "h-8 px-4 text-xs",
        lg: "h-12 px-8 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
