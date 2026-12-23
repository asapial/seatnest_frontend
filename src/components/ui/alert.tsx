import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { Tone } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE_CLASSES: Record<Tone, string> = {
  success: "border-success/25 bg-success-soft text-success",
  warning: "border-marigold-deep/35 bg-warning-soft text-warning",
  danger: "border-brick/25 bg-danger-soft text-danger",
  info: "border-info/20 bg-info-soft text-info",
  neutral: "border-line bg-paper-deep/70 text-ink-soft",
  accent: "border-marigold-deep/35 bg-marigold-soft text-warning",
};

const ICONS: Record<Tone, typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
  neutral: Info,
  accent: AlertTriangle,
};

export interface AlertProps {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, action, className }: AlertProps) {
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm", TONE_CLASSES[tone], className)}
    >
      <Icon aria-hidden className="mt-0.5 h-4.5 w-4.5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold leading-snug">{title}</p> : null}
        {children ? (
          <div className={cn("text-[13.5px] leading-relaxed", title ? "mt-0.5 opacity-90" : "font-medium")}>
            {children}
          </div>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
