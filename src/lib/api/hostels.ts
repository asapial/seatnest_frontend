import {
  arrayFromKeys,
  asRecord,
  bool,
  countValue,
  first,
  isRecord,
  num,
  str,
  stringList,
} from "@/lib/normalize";
import { normalizeGender } from "@/lib/identity";
import type { Hostel, HostelPayload, HostelRoom, ListResult, RoomPayload, Seat, SeatPayload } from "@/lib/types";
import { apiList, apiRequest, extractEntityId, pickEntity, withQuery } from "./core";
import { normalizeRoom, normalizeSeats } from "./public";

export function normalizeHostelRoom(raw: unknown): HostelRoom {
  const root = asRecord(raw);
  const base = normalizeRoom(raw);
  const seatSource = first(root.seats, root.seatGrid, root.beds, root.seatMap);
  const seatsLoaded = seatSource !== undefined;
  const seats = seatsLoaded ? normalizeSeats(seatSource) : [];

  return {
    ...base,
    seats,
    seatsLoaded,
    seatsTotal: base.seatsTotal ?? (seatsLoaded ? seats.length : null),
    seatsAvailable: base.seatsAvailable ?? (seatsLoaded ? seats.filter((seat) => seat.available).length : null),
  };
}

export function normalizeHostel(raw: unknown): Hostel {
  const root = asRecord(raw);
  const manager = isRecord(root.manager)
    ? root.manager
    : isRecord(root.owner)
      ? root.owner
      : isRecord(root.user)
        ? root.user
        : {};
  const roomsRaw = arrayFromKeys(root, ["rooms", "hostelRooms", "roomList"]);
  const rooms = roomsRaw.map(normalizeHostelRoom);

  const roomsCount =
    num(root.roomsCount, root.totalRooms, root.roomCount) ??
    (Array.isArray(root.rooms) ? rooms.length : undefined) ??
    countValue(root._count && isRecord(root._count) ? root._count.rooms : undefined) ??
    null;

  const roomSeatTotals = rooms.map((room) => room.seatsTotal);
  const roomSeatAvailable = rooms.map((room) => room.seatsAvailable);
  const derivedTotal = roomSeatTotals.every((value) => value !== null)
    ? roomSeatTotals.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    : null;
  const derivedAvailable = roomSeatAvailable.every((value) => value !== null)
    ? roomSeatAvailable.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    : null;

  const statusText = (str(root.status) ?? "").toUpperCase();
  const flags = isRecord(root.flags) ? root.flags : {};
  const isActive =
    bool(root.isActive, root.active, flags.active) ??
    (statusText === "ACTIVE" || statusText === "APPROVED" || statusText === "PUBLISHED"
      ? true
      : ["INACTIVE", "SUSPENDED", "DEACTIVATED", "BLOCKED", "DISABLED", "UNAPPROVED"].includes(statusText)
        ? false
        : undefined) ??
    true;

  return {
    id: str(root.id, root._id, root.hostelId) ?? "",
    name: str(root.name, root.hostelName, root.title) ?? "Hostel",
    area: str(root.area, root.location) ?? "",
    address: str(root.address, root.addressLine, root.fullAddress) ?? "",
    description: str(root.description, root.about, root.details) ?? "",
    image: (() => {
      const images = root.images;
      const firstImage = Array.isArray(images)
        ? typeof images[0] === "string"
          ? images[0]
          : str(asRecord(images[0]).url, asRecord(images[0]).image)
        : undefined;
      return str(root.image, root.coverImage, root.coverPhoto, root.photo, root.imageUrl, firstImage) ?? null;
    })(),
    gender: normalizeGender(str(root.gender)) || "ANY",
    facilities: stringList(root.facilities, root.amenities, root.features),
    isActive,
    roomsCount,
    seatsTotal: num(root.seatsTotal, root.totalSeats) ?? derivedTotal,
    seatsAvailable: num(root.seatsAvailable, root.availableSeats, root.freeSeats) ?? derivedAvailable,
    managerName: str(manager.name, root.managerName) ?? "",
    managerEmail: str(manager.email, root.managerEmail) ?? "",
    managerId: str(manager.id, manager._id, root.managerId) ?? "",
    rooms,
    raw,
  };
}

export async function listManagerHostels(query: { page?: number; limit?: number } = {}): Promise<ListResult<Hostel>> {
  const path = withQuery("/api/manager/hostels", { page: query.page ?? 1, limit: query.limit ?? 12 });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["hostels"] });
  return { items: response.data.map(normalizeHostel), meta: response.meta };
}

export async function getHostel(id: string): Promise<Hostel> {
  const response = await apiRequest<unknown>(`/api/hostels/${encodeURIComponent(id)}`, { auth: "required" });
  return normalizeHostel(pickEntity(response.data, ["hostel"]));
}

export async function createHostel(payload: HostelPayload): Promise<string | null> {
  const response = await apiRequest<unknown>("/api/hostels", {
    method: "POST",
    body: payload,
    auth: "required",
  });
  return extractEntityId(response.data, ["hostel"]);
}

export async function updateHostel(id: string, payload: Partial<HostelPayload>): Promise<void> {
  await apiRequest<unknown>(`/api/hostels/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
    auth: "required",
  });
}

export async function deleteHostel(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/hostels/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: "required",
  });
}

export async function createRoom(payload: RoomPayload): Promise<void> {
  await apiRequest<unknown>("/api/rooms", {
    method: "POST",
    body: {
      hostelId: payload.hostelId,
      name: payload.name,
      rent: payload.rent,
      gender: payload.gender,
      ac: payload.ac,
      ...(payload.floor ? { floor: payload.floor } : {}),
    },
    auth: "required",
  });
}

export async function updateRoom(roomId: string, payload: Omit<RoomPayload, "hostelId">): Promise<void> {
  await apiRequest<unknown>(`/api/rooms/${encodeURIComponent(roomId)}`, {
    method: "PATCH",
    body: {
      name: payload.name,
      rent: payload.rent,
      gender: payload.gender,
      ac: payload.ac,
      ...(payload.floor ? { floor: payload.floor } : {}),
    },
    auth: "required",
  });
}

export async function deleteRoom(roomId: string): Promise<void> {
  await apiRequest<unknown>(`/api/rooms/${encodeURIComponent(roomId)}`, {
    method: "DELETE",
    auth: "required",
  });
}

export async function listSeatsForRoom(roomId: string): Promise<Seat[]> {
  const response = await apiList<unknown>(withQuery("/api/seats", { roomId, limit: 200 }), {
    auth: "required",
    keys: ["seats"],
  });
  return normalizeSeats(response.data);
}

export async function createSeat(payload: Required<Pick<SeatPayload, "roomId" | "label" | "status">>): Promise<void> {
  await apiRequest<unknown>("/api/seats", {
    method: "POST",
    body: payload,
    auth: "required",
  });
}

export async function updateSeat(seatId: string, payload: Pick<SeatPayload, "label" | "status">): Promise<void> {
  await apiRequest<unknown>(`/api/seats/${encodeURIComponent(seatId)}`, {
    method: "PATCH",
    body: payload,
    auth: "required",
  });
}

export async function deleteSeat(seatId: string): Promise<void> {
  await apiRequest<unknown>(`/api/seats/${encodeURIComponent(seatId)}`, {
    method: "DELETE",
    auth: "required",
  });
}
