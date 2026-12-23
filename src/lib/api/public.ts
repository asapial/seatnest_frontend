import {
  asRecord,
  bool,
  first,
  isRecord,
  num,
  str,
  stringList,
  uniqueStrings,
} from "@/lib/normalize";
import { normalizeGender } from "@/lib/identity";
import type { AreaSummary, PublicSummary, Room, RoomDetail, RoomFilters, Seat } from "@/lib/types";
import { apiList, apiRequest, withQuery } from "./core";

const UNAVAILABLE_SEAT_STATUSES = new Set([
  "BOOKED",
  "OCCUPIED",
  "TAKEN",
  "RESERVED",
  "HOLD",
  "HELD",
  "ON_HOLD",
  "PENDING",
  "BLOCKED",
  "MAINTENANCE",
  "UNAVAILABLE",
  "INACTIVE",
  "DISABLED",
  "CLOSED",
]);

function countOf(value: unknown): number | undefined {
  if (Array.isArray(value)) return value.length;
  return num(value);
}

export function normalizePublicSummary(input: unknown): PublicSummary {
  const root = asRecord(input);
  const stats = isRecord(root.summary) ? root.summary : isRecord(root.stats) ? root.stats : root;

  const hostelsRaw = Array.isArray(stats.hostels) ? stats.hostels : Array.isArray(root.hostels) ? root.hostels : null;
  const roomsRaw = Array.isArray(stats.rooms) ? stats.rooms : Array.isArray(root.rooms) ? root.rooms : null;

  const hostels = countOf(stats.hostels) ?? num(stats.totalHostels, stats.hostelCount, root.totalHostels) ?? 0;
  const rooms = countOf(stats.rooms) ?? num(stats.totalRooms, stats.roomCount, root.totalRooms) ?? 0;
  const freeSeats =
    countOf(stats.freeSeats) ??
    num(stats.freeSeats, stats.availableSeats, stats.vacantSeats, stats.freeBeds, root.freeSeats) ??
    0;
  const students =
    countOf(stats.students) ??
    num(stats.students, stats.totalStudents, stats.studentCount, stats.registeredStudents, root.students) ??
    0;

  const areaCandidates = [
    stats.areas,
    stats.byArea,
    stats.areaCounts,
    stats.areasByRoomCount,
    stats.areaStats,
    root.areas,
    root.byArea,
  ];
  let areasSource: unknown[] = [];
  for (const candidate of areaCandidates) {
    if (Array.isArray(candidate) && candidate.length > 0) {
      areasSource = candidate;
      break;
    }
  }

  const areas: AreaSummary[] = [];
  for (const item of areasSource) {
    if (typeof item === "string") {
      const name = item.trim();
      if (name) areas.push({ name, roomCount: 1, freeSeats: null });
      continue;
    }
    if (!isRecord(item)) continue;
    const name = str(item.name, item.area, item.location, item.areaName, item.label, item._id);
    if (!name) continue;
    const roomCount = num(item.roomCount, item.rooms, item.count, item.totalRooms, item.listings) ?? 0;
    const freeSeats = num(item.freeSeats, item.availableSeats, item.vacantSeats, item.freeBeds) ?? null;
    areas.push({ name, roomCount: countOf(item.rooms) ?? roomCount, freeSeats });
  }

  // Fall back to grouping room listings when the summary doesn't ship areas.
  if (areas.length === 0 && Array.isArray(roomsRaw)) {
    const groups = new Map<string, { roomCount: number; freeSeats: number }>();
    for (const rawRoom of roomsRaw) {
      const room = normalizeRoom(rawRoom);
      const name = room.area || room.hostelName;
      if (!name) continue;
      const group = groups.get(name) ?? { roomCount: 0, freeSeats: 0 };
      group.roomCount += 1;
      group.freeSeats += room.seatsAvailable ?? 0;
      groups.set(name, group);
    }
    for (const [name, group] of groups) {
      areas.push({ name, roomCount: group.roomCount, freeSeats: group.freeSeats });
    }
  } else if (areas.length === 0 && Array.isArray(hostelsRaw)) {
    const groups = new Map<string, number>();
    for (const rawHostel of hostelsRaw) {
      const hostel = asRecord(rawHostel);
      const name = str(hostel.area, hostel.location);
      if (!name) continue;
      groups.set(name, (groups.get(name) ?? 0) + (num(hostel.roomsCount, hostel.roomCount) ?? 1));
    }
    for (const [name, roomCount] of groups) areas.push({ name, roomCount, freeSeats: null });
  }

  areas.sort((a, b) => b.roomCount - a.roomCount || a.name.localeCompare(b.name));

  return { hostels, rooms, freeSeats, students, areas };
}

function normalizeSeat(raw: unknown, index: number): Seat {
  if (typeof raw === "string") {
    const label = raw.trim() || `Seat ${index + 1}`;
    return { id: `${label}-${index}`, label, status: "AVAILABLE", available: true, raw };
  }

  const record = asRecord(raw);
  const label =
    str(record.label, record.seatNumber, record.seatNo, record.number, record.name, record.code, record.title) ??
    `Seat ${index + 1}`;
  const id = str(record.id, record.seatId, record._id, record.uuid) ?? `${label}-${index}`;

  let status = (str(record.status, record.bookingStatus, record.state, record.availability) ?? "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  const explicitAvailable = bool(record.isAvailable, record.available, record.vacant);
  const explicitlyTaken = bool(
    record.isBooked,
    record.occupied,
    record.isOccupied,
    record.isReserved,
    record.isBlocked,
  );

  let available: boolean;
  if (UNAVAILABLE_SEAT_STATUSES.has(status) || explicitlyTaken === true || explicitAvailable === false) {
    available = false;
  } else {
    available = true;
  }
  if (!status) status = available ? "AVAILABLE" : "BOOKED";

  return { id, label, status, available, raw };
}

export function normalizeSeats(input: unknown): Seat[] {
  if (Array.isArray(input)) {
    return input.map((item, index) => normalizeSeat(item, index));
  }
  if (isRecord(input)) {
    // Seat maps grouped by row/floor: { A: [...], B: [...] }
    const flattened: unknown[] = [];
    for (const value of Object.values(input)) {
      if (Array.isArray(value)) flattened.push(...value);
    }
    return flattened.map((item, index) => normalizeSeat(item, index));
  }
  return [];
}

function imageUrls(...values: unknown[]): string[] {
  const urls: string[] = [];
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      urls.push(value.trim());
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string" && item.trim()) urls.push(item.trim());
        else if (isRecord(item)) {
          const url = str(item.url, item.image, item.src, item.path);
          if (url) urls.push(url);
        }
      }
    }
  }
  return uniqueStrings(urls);
}

export function normalizeRoom(raw: unknown): Room {
  const root = asRecord(raw);
  const hostelRel = isRecord(root.hostel) ? root.hostel : {};
  const image = imageUrls(
    root.image,
    root.coverImage,
    root.coverPhoto,
    root.photo,
    root.imageUrl,
    root.thumbnail,
    root.images,
    hostelRel.image,
    hostelRel.coverImage,
    hostelRel.images,
  )[0] ?? null;

  const seatSource = first(root.seats, root.seatGrid, root.beds, root.seatMap);
  const derivedSeats = seatSource !== undefined ? normalizeSeats(seatSource) : null;
  const seatsTotal =
    num(root.seatsTotal, root.totalSeats, root.capacity, root.seatCount, root.totalSeat) ??
    (derivedSeats ? derivedSeats.length : undefined) ??
    num(Array.isArray(root.seats) ? root.seats.length : undefined) ??
    null;
  const seatsAvailable =
    num(
      root.seatsAvailable,
      root.availableSeats,
      root.freeSeats,
      root.vacantSeats,
      root.availableSeat,
      root.available,
    ) ??
    (derivedSeats ? derivedSeats.filter((seat) => seat.available).length : undefined) ??
    null;

  const acBool = bool(
    root.ac,
    root.hasAc,
    root.hasAC,
    root.isAc,
    root.airConditioned,
    hostelRel.ac,
    hostelRel.hasAc,
  );
  const acText = (str(root.ac, root.acType, root.roomType, root.type, hostelRel.ac) ?? "").toUpperCase();
  const ac =
    acBool ??
    (acText
      ? acText.includes("NON") || acText.includes("FAN")
        ? false
        : acText.includes("AC") || acText.includes("AIR")
      : false);

  const gender = normalizeGender(str(root.gender, root.roomGender, root.seatGender, hostelRel.gender)) || "ANY";

  return {
    id: str(root.id, root._id, root.roomId) ?? "",
    roomName: str(root.name, root.roomName, root.title, root.roomNumber, root.number) ?? "Room",
    hostelId: str(root.hostelId, hostelRel.id, hostelRel._id) ?? "",
    hostelName: str(root.hostelName, hostelRel.name, root.buildingName) ?? "Hostel",
    area: str(root.area, hostelRel.area, root.location, hostelRel.location) ?? "",
    address: str(root.address, hostelRel.address, root.location, hostelRel.addressLine) ?? "",
    gender,
    rent: num(root.rent, root.price, root.monthlyRent, root.rentPerMonth, root.cost, root.pricePerMonth) ?? 0,
    seatsTotal,
    seatsAvailable,
    ac,
    image,
    facilities: stringList(root.facilities, root.amenities, root.features, hostelRel.facilities, hostelRel.amenities),
    description: str(root.description, root.details, root.about, hostelRel.description) ?? "",
    floor: str(root.floor, root.floorNo, root.floorNumber),
    rating: num(root.rating, root.averageRating, root.reviewScore) ?? null,
    raw,
  };
}

export function normalizeRoomDetail(raw: unknown): RoomDetail {
  const root = asRecord(raw);
  const hostelRel = isRecord(root.hostel) ? root.hostel : {};
  const base = normalizeRoom(raw);
  const seats = normalizeSeats(first(root.seats, root.seatGrid, root.beds, root.seatMap));
  const images = imageUrls(
    base.image,
    root.images,
    root.gallery,
    root.photos,
    hostelRel.images,
    hostelRel.gallery,
  );
  if (images.length === 0 && base.image) images.push(base.image);
  return {
    ...base,
    seats,
    images,
    rules: stringList(root.rules, root.houseRules, hostelRel.rules, hostelRel.houseRules),
  };
}

export async function getPublicSummary(): Promise<PublicSummary> {
  const response = await apiRequest<unknown>("/api/public/summary");
  return normalizePublicSummary(response.data);
}

export interface RoomsQueryResult {
  rooms: Room[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export async function listRooms(filters: RoomFilters = {}): Promise<RoomsQueryResult> {
  const gender = normalizeGender(filters.gender);
  const path = withQuery("/api/rooms", {
    q: filters.q?.trim() || undefined,
    gender: gender === "MALE" || gender === "FEMALE" ? gender : undefined,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    ac: filters.ac,
    sort: filters.sort,
    page: filters.page,
    limit: filters.limit,
  });
  const response = await apiList<unknown>(path, { keys: ["rooms"] });
  return {
    rooms: response.data.map(normalizeRoom),
    meta: response.meta,
  };
}

export async function getRoom(id: string): Promise<RoomDetail> {
  const response = await apiRequest<unknown>(`/api/rooms/${encodeURIComponent(id)}`);
  const payload = isRecord(response.data) && isRecord(response.data.room) ? response.data.room : response.data;
  return normalizeRoomDetail(payload);
}
