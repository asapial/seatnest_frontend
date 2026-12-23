import Link from "next/link";
import { MapPin, Snowflake } from "lucide-react";
import { SmartImage } from "@/components/ui/media";
import type { Room } from "@/lib/types";
import { cn, formatBDT, formatNumber, genderLabel } from "@/lib/utils";

export function RoomCard({ room }: { room: Room }) {
  const seats = room.seatsAvailable;
  const seatsLabel =
    seats === null || seats === undefined
      ? "Check availability"
      : seats > 0
        ? `${formatNumber(seats)} ${seats === 1 ? "seat" : "seats"} free`
        : "No seats free";
  const seatsClass =
    seats === null || seats === undefined
      ? "text-ink-muted"
      : seats > 0
        ? "text-success"
        : "text-danger";

  return (
    <Link
      href={`/rooms/${encodeURIComponent(room.id)}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pine/35 hover:shadow-lift"
    >
      <div className="relative">
        <SmartImage
          src={room.image}
          alt={`${room.roomName} at ${room.hostelName}`}
          className="h-44 w-full"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-full border border-paper/25 bg-ink/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-paper backdrop-blur-sm">
            {genderLabel(room.gender)}
          </span>
          {room.ac ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-paper/40 bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-pine">
              <Snowflake className="h-3 w-3" aria-hidden />
              AC
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-pine" aria-hidden />
          <span className="truncate">
            {room.area || "Area not listed"}
            {room.hostelName ? ` · ${room.hostelName}` : ""}
          </span>
        </p>
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-pine-deep">
          {room.roomName}
        </h3>

        {room.facilities.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {room.facilities.slice(0, 3).map((facility) => (
              <li key={facility} className="rounded-md bg-paper-deep px-2 py-0.5 text-[11.5px] text-ink-soft">
                {facility}
              </li>
            ))}
            {room.facilities.length > 3 ? (
              <li className="rounded-md px-1 py-0.5 text-[11.5px] text-ink-muted">+{room.facilities.length - 3}</li>
            ) : null}
          </ul>
        ) : room.description ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">{room.description}</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line/70 pt-4">
          <p className="whitespace-nowrap">
            <span className="font-display text-xl font-semibold tracking-tight text-ink">{formatBDT(room.rent)}</span>
            <span className="ml-1 text-xs text-ink-muted">/month</span>
          </p>
          <p className={cn("text-right text-xs font-semibold", seatsClass)}>{seatsLabel}</p>
        </div>
      </div>
    </Link>
  );
}
