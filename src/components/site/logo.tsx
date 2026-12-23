import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  tone = "dark",
  className,
  href = "/",
}: {
  tone?: "dark" | "light";
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="SeatNest home"
      className={cn("inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      <span
        aria-hidden
        className={cn(
          "grid h-9 w-9 shrink-0 grid-cols-2 gap-[3px] rounded-[11px] p-[7px]",
          tone === "light" ? "bg-marigold" : "bg-pine",
        )}
      >
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={cn(
              "rounded-[3.5px]",
              tone === "light"
                ? index === 0
                  ? "bg-paper"
                  : "bg-ink/85"
                : index === 0
                  ? "bg-marigold"
                  : "bg-paper/80",
            )}
          />
        ))}
      </span>
      <span
        className={cn(
          "font-display text-[1.3rem] font-bold leading-none tracking-[-0.03em]",
          tone === "light" ? "text-paper" : "text-ink",
        )}
      >
        SeatNest
      </span>
    </Link>
  );
}
