import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#453478] text-white hover:bg-[#32245f]",
        outline: "border border-[#dedbe6] bg-white hover:bg-violet-50",
        ghost: "hover:bg-violet-50",
      },
      size: {
        default: "h-12 px-5",
        sm: "min-h-10 px-3 text-sm",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={twMerge(variants({ variant, size }), className)}
      {...props}
    />
  );
}
