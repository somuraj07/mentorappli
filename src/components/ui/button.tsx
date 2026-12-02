import Link from "next/link";
import { forwardRef, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

const variants = {
  primary: "bg-primary text-on-primary shadow-[0_8px_18px_-10px_rgb(23_58_32/0.8)] hover:-translate-y-px hover:bg-primary/92 hover:shadow-[0_12px_24px_-12px_rgb(23_58_32/0.8)]",
  secondary: "border border-line-strong bg-surface text-ink hover:border-accent/40 hover:bg-accent-soft hover:text-accent-strong",
  ghost: "text-ink-2 hover:bg-sunken hover:text-ink",
  danger: "bg-danger text-on-primary hover:bg-danger/90",
  "danger-ghost": "text-danger hover:bg-danger-soft",
  accent: "bg-primary text-on-primary shadow-[0_8px_18px_-10px_rgb(23_58_32/0.8)] hover:-translate-y-px hover:bg-primary/92",
  outline: "border border-accent/50 text-accent-strong hover:bg-accent-soft",
} as const;

const sizes = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-[14px]",
  lg: "h-12 px-5 text-[15px]",
  icon: "size-10",
} as const;

export interface ButtonStyleProps {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

export const buttonStyles = ({ variant = "primary", size = "md" }: ButtonStyleProps = {}, className?: string) =>
  cn(base, variants[variant], sizes[size], className);

export const Button = forwardRef<HTMLButtonElement, ComponentProps<"button"> & ButtonStyleProps>(
  ({ variant, size, className, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={buttonStyles({ variant, size }, className)} {...props} />
  ),
);
Button.displayName = "Button";

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & ButtonStyleProps) {
  return <Link className={buttonStyles({ variant, size }, className)} {...props} />;
}
