"use client";

import { useId, useState, type FormEvent } from "react";
import { BedDouble, Pencil, Plus, Trash2 } from "lucide-react";
import { applyFormError } from "@/components/auth/form-errors";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { CheckboxField, SelectField, TextField } from "@/components/ui/field";
import { EmptyState, ErrorState, InlineSpinner, Skeleton } from "@/components/ui/states";
import { getErrorMessage } from "@/lib/api/core";
import {
  createRoom,
  createSeat,
  deleteRoom,
  deleteSeat,
  listSeatsForRoom,
  updateRoom,
  updateSeat,
} from "@/lib/api/hostels";
import { useApiData } from "@/lib/hooks";
import type { Hostel, HostelRoom, RoomPayload, Seat } from "@/lib/types";
import { cn, formatBDT, formatNumber, genderLabel, titleCase } from "@/lib/utils";
import {
  SEAT_STATUSES,
  roomSchema,
  seatSchema,
  validate,
  type RoomFormValues,
  type SeatFormValues,
} from "@/lib/validation";

type RoomGender = RoomFormValues["gender"];
type SeatStatus = SeatFormValues["status"];

const SEAT_TONES: Record<string, string> = {
  AVAILABLE: "border-success/35 bg-success-soft/70",
  BOOKED: "border-line-strong bg-paper-deep",
  BLOCKED: "border-brick/30 bg-danger-soft/70",
  MAINTENANCE: "border-marigold-deep/35 bg-warning-soft/80",
};

function roomGender(value: string | undefined): RoomGender {
  return value === "MALE" || value === "FEMALE" || value === "ANY" ? value : "ANY";
}

function seatFormStatus(value: string | undefined): SeatStatus {
  const key = (value ?? "").toUpperCase();
  if ((SEAT_STATUSES as readonly string[]).includes(key)) return key as SeatStatus;
  if (["OCCUPIED", "RESERVED", "FULL", "TAKEN"].includes(key)) return "BOOKED";
  if (["DISABLED", "INACTIVE", "UNAVAILABLE"].includes(key)) return "BLOCKED";
  if (["REPAIR", "UNDER_MAINTENANCE", "FIXING"].includes(key)) return "MAINTENANCE";
  return "AVAILABLE";
}

function roomInitialValues(room?: HostelRoom): RoomFormValues {
  return {
    name: room?.roomName ?? "",
    rent: room ? String(room.rent || "") : "",
    gender: roomGender(room?.gender),
    floor: room?.floor ?? "",
    ac: room?.ac ?? false,
  };
}

function seatInitialValues(seat: Seat | null): SeatFormValues {
  return { label: seat?.label ?? "", status: seatFormStatus(seat?.status) };
}

/* ── Rooms & seats manager (edit-hostel screen) ──────────────────────────── */

export function HostelRoomManager({ hostel, onChanged }: { hostel: Hostel; onChanged: () => void }) {
  const toast = useToast();
  const rooms = hostel.rooms ?? [];
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(null);
  const [roomDialog, setRoomDialog] = useState<{ room: HostelRoom | null } | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<HostelRoom | null>(null);
  const [deletingRoom, setDeletingRoom] = useState(false);
  const [roomDeleteError, setRoomDeleteError] = useState<string | null>(null);

  async function handleDeleteRoom() {
    if (!roomToDelete || deletingRoom) return;
    const target = roomToDelete;
    setDeletingRoom(true);
    setRoomDeleteError(null);
    try {
      await deleteRoom(target.id);
    } catch (error) {
      setRoomDeleteError(getErrorMessage(error));
      setDeletingRoom(false);
      return;
    }
    toast.success(`"${target.roomName}" was deleted.`);
    setRoomToDelete(null);
    setDeletingRoom(false);
    setExpandedRoomId((current) => (current === target.id ? null : current));
    onChanged();
  }

  return (
    <>
      <section
        aria-label="Rooms and seats"
        className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Rooms &amp; seats</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              Rooms belong to this hostel. Add seats to each room and keep them available so students can book
              them.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setRoomDialog({ room: null })}>
            <Plus className="h-4 w-4" aria-hidden />
            Add room
          </Button>
        </div>

        <div className="mt-5">
          {rooms.length === 0 ? (
            <EmptyState
              compact
              icon={<BedDouble className="h-5 w-5" aria-hidden />}
              title="No rooms yet"
              description="Add your first room with its monthly rent, then add seats so students have something to book."
              action={
                <Button variant="primary" size="md" onClick={() => setRoomDialog({ room: null })}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add your first room
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {rooms.map((room) => (
                <RoomRow
                  key={room.id || room.roomName}
                  room={room}
                  expanded={expandedRoomId === room.id && Boolean(room.id)}
                  onToggle={() => {
                    if (!room.id) return;
                    setExpandedRoomId((current) => (current === room.id ? null : room.id));
                  }}
                  onEdit={() => setRoomDialog({ room })}
                  onDelete={() => {
                    setRoomDeleteError(null);
                    setRoomToDelete(room);
                  }}
                  onChanged={onChanged}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      {roomDialog ? (
        <RoomFormDialog
          key={roomDialog.room?.id ?? "new"}
          hostelId={hostel.id}
          room={roomDialog.room ?? undefined}
          onClose={() => setRoomDialog(null)}
          onSaved={() => {
            setRoomDialog(null);
            onChanged();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(roomToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingRoom) {
            setRoomToDelete(null);
            setRoomDeleteError(null);
          }
        }}
        title={`Delete "${roomToDelete?.roomName ?? "this room"}"?`}
        description="This removes the room and its seats from the hostel. If a student is holding or has booked one of its seats, the server will refuse until that booking is cleared. This can't be undone."
        confirmLabel="Delete room"
        tone="danger"
        loading={deletingRoom}
        onConfirm={handleDeleteRoom}
      >
        {roomDeleteError ? (
          <Alert tone="danger" title="We couldn't delete this room">
            {roomDeleteError}
          </Alert>
        ) : null}
      </ConfirmDialog>
    </>
  );
}

/* ── Room row ────────────────────────────────────────────────────────────── */

function RoomRow({
  room,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  onChanged,
}: {
  room: HostelRoom;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onChanged: () => void;
}) {
  const panelId = useId();
  const seatsTotal = room.seatsLoaded ? room.seats.length : room.seatsTotal;
  const freeSeats = room.seatsLoaded ? room.seats.filter((seat) => seat.available).length : room.seatsAvailable;
  const hasFree = freeSeats !== null && freeSeats > 0;
  const missingId = !room.id;

  return (
    <li className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="break-words font-display text-base font-semibold tracking-tight text-ink">
              {room.roomName}
            </h3>
            <Badge tone="neutral">{genderLabel(room.gender)}</Badge>
            <Badge tone={room.ac ? "info" : "neutral"}>{room.ac ? "AC" : "Non-AC"}</Badge>
            {room.floor ? <Badge tone="neutral">Floor {room.floor}</Badge> : null}
          </div>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            <span className="font-mono font-semibold tabular text-ink">{formatBDT(room.rent)}</span> / month
            <span aria-hidden> · </span>
            <span className={cn("font-medium", hasFree ? "text-success" : "text-ink-soft")}>
              {freeSeats === null ? "—" : formatNumber(freeSeats)} free
            </span>{" "}
            of {seatsTotal === null ? "—" : formatNumber(seatsTotal)} seats
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
            disabled={missingId}
            title={missingId ? "This room has no ID, so its seats can't be managed." : undefined}
          >
            <BedDouble className="h-3.5 w-3.5" aria-hidden />
            {expanded ? "Hide seats" : "Seats"}
          </Button>
          <Button variant="outline" size="sm" onClick={onEdit} aria-label={`Edit ${room.roomName}`} disabled={missingId}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Edit
          </Button>
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={onDelete}
            aria-label={`Delete ${room.roomName}`}
            disabled={missingId}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Delete
          </Button>
        </div>
      </div>

      {expanded ? (
        <div id={panelId} className="mt-4 border-t border-line pt-4">
          <RoomSeatsPanel room={room} onChanged={onChanged} />
        </div>
      ) : null}
    </li>
  );
}

/* ── Seats panel (inside an expanded room) ───────────────────────────────── */

function RoomSeatsPanel({ room, onChanged }: { room: HostelRoom; onChanged: () => void }) {
  const toast = useToast();
  const { data, error, loading, refetch } = useApiData(`manager:room-seats:${room.id}`, () =>
    listSeatsForRoom(room.id),
  );
  const [seatDialog, setSeatDialog] = useState<{ seat: Seat | null } | null>(null);
  const [seatToDelete, setSeatToDelete] = useState<Seat | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDeleteSeat() {
    if (!seatToDelete || deleting) return;
    const target = seatToDelete;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteSeat(target.id);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
      return;
    }
    toast.success(`Seat ${target.label} was deleted.`);
    setSeatToDelete(null);
    setDeleting(false);
    refetch();
    onChanged();
  }

  const seats = data ?? [];
  const available = seats.filter((seat) => seat.available).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="break-words font-display text-[15px] font-semibold tracking-tight text-ink">
            Seats in {room.roomName}
          </h4>
          {data ? (
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              {formatNumber(seats.length)} {seats.length === 1 ? "seat" : "seats"} ·{" "}
              <span className={cn("font-medium", available > 0 ? "text-success" : "text-ink-soft")}>
                {formatNumber(available)} available
              </span>
            </p>
          ) : null}
        </div>
        <Button variant="outline" size="sm" onClick={() => setSeatDialog({ seat: null })}>
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add seat
        </Button>
      </div>

      <div className="mt-3.5">
        {loading && !data ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[70px] w-full rounded-2xl" />
            ))}
          </div>
        ) : error && !data ? (
          <ErrorState compact message={getErrorMessage(error)} onRetry={refetch} />
        ) : seats.length === 0 ? (
          <EmptyState
            compact
            icon={<BedDouble className="h-5 w-5" aria-hidden />}
            title="No seats in this room yet"
            description="Add seats like A1, A2 and B1 so students can pick one to book."
            action={
              <Button variant="primary" size="sm" onClick={() => setSeatDialog({ seat: null })}>
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Add first seat
              </Button>
            }
          />
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {seats.map((seat, index) => (
                <SeatTile
                  key={seat.id || `${seat.label}-${index}`}
                  seat={seat}
                  onEdit={() => setSeatDialog({ seat })}
                  onDelete={() => {
                    setDeleteError(null);
                    setSeatToDelete(seat);
                  }}
                />
              ))}
            </ul>
            {loading ? (
              <p className="mt-2.5 inline-flex items-center gap-2 text-xs text-ink-muted">
                <InlineSpinner />
                Refreshing seats…
              </p>
            ) : null}
          </>
        )}
      </div>

      {seatDialog ? (
        <SeatFormDialog
          key={seatDialog.seat?.id ?? "new"}
          roomId={room.id}
          roomName={room.roomName}
          seat={seatDialog.seat}
          onClose={() => setSeatDialog(null)}
          onSaved={() => {
            setSeatDialog(null);
            refetch();
            onChanged();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(seatToDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setSeatToDelete(null);
            setDeleteError(null);
          }
        }}
        title={`Delete seat ${seatToDelete?.label ?? ""}?`}
        description={`This removes the seat from ${room.roomName}. If a student is holding or has booked it, the server will refuse until that booking is cleared.`}
        confirmLabel="Delete seat"
        tone="danger"
        loading={deleting}
        onConfirm={handleDeleteSeat}
      >
        {deleteError ? (
          <Alert tone="danger" title="We couldn't delete this seat">
            {deleteError}
          </Alert>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function SeatTile({ seat, onEdit, onDelete }: { seat: Seat; onEdit: () => void; onDelete: () => void }) {
  const status = seatFormStatus(seat.status || (seat.available ? "AVAILABLE" : "BOOKED"));
  const disabled = !seat.id;

  return (
    <li className={cn("rounded-2xl border px-3 py-2.5", SEAT_TONES[status] ?? "border-line bg-card")}>
      <div className="flex items-center justify-between gap-1.5">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm font-semibold tabular text-ink" title={seat.label}>
            {seat.label}
          </p>
          <p className="mt-0.5 truncate text-[11.5px] text-ink-muted">{titleCase(status)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            disabled={disabled}
            aria-label={`Edit seat ${seat.label}`}
            title="Edit seat"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-card hover:text-pine disabled:pointer-events-none disabled:opacity-45"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={disabled}
            aria-label={`Delete seat ${seat.label}`}
            title="Delete seat"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-card hover:text-danger disabled:pointer-events-none disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}

/* ── Room dialog ─────────────────────────────────────────────────────────── */

function RoomFormDialog({
  hostelId,
  room,
  onClose,
  onSaved,
}: {
  hostelId: string;
  room?: HostelRoom;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const formId = useId();
  const [values, setValues] = useState<RoomFormValues>(() => roomInitialValues(room));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof RoomFormValues>(key: K, value: RoomFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const result = validate(roomSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const next = result.data;
    const payload: Omit<RoomPayload, "hostelId"> = {
      name: next.name.trim(),
      rent: Number(next.rent),
      gender: next.gender,
      ac: next.ac,
      ...(next.floor ? { floor: next.floor } : {}),
    };

    setSaving(true);
    try {
      if (room) {
        await updateRoom(room.id, payload);
        toast.success(`"${payload.name}" was updated.`);
      } else {
        await createRoom({ hostelId, ...payload });
        toast.success(`"${payload.name}" was added. Add seats so students can book them.`);
      }
    } catch (error) {
      applyFormError(error, {
        knownFields: ["name", "rent", "gender", "floor", "ac"],
        aliases: {
          roomName: "name",
          monthlyRent: "rent",
          price: "rent",
          rentAmount: "rent",
          isAc: "ac",
          airConditioned: "ac",
          roomGender: "gender",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <Dialog
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      busy={saving}
      title={room ? `Edit ${room.roomName}` : "Add a room"}
      description={
        room
          ? "Update this room's rent, AC, floor or who can stay."
          : "Set the room's monthly rent and who can stay, then add its seats."
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={saving} disabled={saving}>
            {saving ? "Saving…" : room ? "Save room" : "Add room"}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        {formError ? (
          <Alert tone="danger" title="We couldn't save this room">
            {formError}
          </Alert>
        ) : null}
        <TextField
          label="Room name or number"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          error={errors.name}
          placeholder="e.g. Room 101 or A"
          maxLength={60}
          disabled={saving}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Monthly rent (৳)"
            value={values.rent}
            onChange={(event) => update("rent", event.target.value)}
            error={errors.rent}
            type="text"
            inputMode="numeric"
            placeholder="e.g. 6500"
            hint="Whole taka per month, between ৳1 and ৳500,000."
            disabled={saving}
          />
          <TextField
            label="Floor (optional)"
            value={values.floor}
            onChange={(event) => update("floor", event.target.value)}
            error={errors.floor}
            placeholder="e.g. 2nd"
            maxLength={30}
            disabled={saving}
          />
        </div>
        <SelectField
          label="Who can stay in this room?"
          value={values.gender}
          onChange={(event) => update("gender", event.target.value as RoomGender)}
          error={errors.gender}
          hint="Must match the hostel's audience — a co-ed hostel can still have boys-only or girls-only rooms."
          disabled={saving}
        >
          <option value="ANY">Co-ed / any student</option>
          <option value="MALE">Boys only</option>
          <option value="FEMALE">Girls only</option>
        </SelectField>
        <CheckboxField
          label="Air conditioned (AC)"
          checked={values.ac}
          onChange={(checked) => update("ac", checked)}
          hint="Turn on if this room has AC. Students can filter by AC when browsing."
          disabled={saving}
        />
      </form>
    </Dialog>
  );
}

/* ── Seat dialog ─────────────────────────────────────────────────────────── */

function SeatFormDialog({
  roomId,
  roomName,
  seat,
  onClose,
  onSaved,
}: {
  roomId: string;
  roomName: string;
  seat: Seat | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const formId = useId();
  const [values, setValues] = useState<SeatFormValues>(() => seatInitialValues(seat));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof SeatFormValues>(key: K, value: SeatFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const result = validate(seatSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const next = result.data;
    const payload = { label: next.label.trim(), status: next.status };

    setSaving(true);
    try {
      if (seat) {
        await updateSeat(seat.id, payload);
        toast.success(`Seat ${payload.label} was updated.`);
      } else {
        await createSeat({ roomId, ...payload });
        toast.success(`Seat ${payload.label} was added to ${roomName}.`);
      }
    } catch (error) {
      applyFormError(error, {
        knownFields: ["label", "status"],
        aliases: {
          seatLabel: "label",
          seatNumber: "label",
          name: "label",
          seatStatus: "status",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <Dialog
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      busy={saving}
      size="sm"
      title={seat ? `Edit seat ${seat.label}` : "Add a seat"}
      description={
        seat
          ? `Update the label or status of this seat in ${roomName}.`
          : `Add a bookable seat to ${roomName}. Students pick a seat when they apply.`
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={saving} disabled={saving}>
            {saving ? "Saving…" : seat ? "Save seat" : "Add seat"}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        {formError ? (
          <Alert tone="danger" title="We couldn't save this seat">
            {formError}
          </Alert>
        ) : null}
        <TextField
          label="Seat label"
          value={values.label}
          onChange={(event) => update("label", event.target.value)}
          error={errors.label}
          placeholder="e.g. A1"
          maxLength={20}
          hint="Short code students will see, like A1, A2 or B3."
          disabled={saving}
        />
        <SelectField
          label="Seat status"
          value={values.status}
          onChange={(event) => update("status", event.target.value as SeatStatus)}
          error={errors.status}
          hint="Available seats can be booked. Blocked or maintenance seats can't be chosen by students."
          disabled={saving}
        >
          {SEAT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {titleCase(status)}
            </option>
          ))}
        </SelectField>
      </form>
    </Dialog>
  );
}
