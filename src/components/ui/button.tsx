import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "outline"
  | "ghost"
  | "subtle"
  | "danger"
  | "dangerOutline"
  | "lightOutline";

export type ButtonSize = "sm" | "md" | "lg" | "icon" | "iconSm";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-150 select-none disabled:cursor-not-allowed disabled:opacity-55 active:translate-y-px";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-pine text-paper shadow-[0_10px_22px_-14px_rgba(18,53,42,0.9)] hover:bg-pine-deep",
  accent: "bg-marigold text-ink hover:bg-marigold-deep",
  outline: "border border-line-strong bg-card text-ink hover:border-pine hover:bg-mist/70",
  ghost: "text-ink-soft hover:bg-mist hover:text-ink",
  subtle: "bg-mist text-pine-deep hover:bg-line",
  danger: "bg-brick text-white hover:bg-danger",
  dangerOutline: "border border-brick/35 bg-card text-danger hover:bg-danger-soft",
  lightOutline: "border border-paper/30 bg-transparent text-paper hover:border-paper hover:bg-paper/10",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10",
  iconSm: "h-8 w-8",
};

export function buttonClasses(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  const { variant = "primary", size = "md", className } = options;
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
