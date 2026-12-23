export type Role = "STUDENT" | "MANAGER" | "ADMIN";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "accent";

export type UnknownRecord = Record<string, unknown>;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/* ── Auth / user ─────────────────────────────────────────────────────────── */

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
  phone: string;
  gender: string;
  emailVerified: boolean;
  isActive: boolean;
  twoFactorEnabled: boolean;
  isDemo: boolean;
  createdAt?: string;
  activeBookingId: string | null;
  hasActiveBooking: boolean;
  raw?: unknown;
}

export interface LoginOutcome {
  twoFactorRequired: boolean;
  emailVerified: boolean | null;
  user: User | null;
  raw: unknown;
}

/* ── Public discovery ────────────────────────────────────────────────────── */

export interface AreaSummary {
  name: string;
  roomCount: number;
  freeSeats: number | null;
}

export interface PublicSummary {
  hostels: number;
  rooms: number;
  freeSeats: number;
  students: number;
  areas: AreaSummary[];
}

export interface Room {
  id: string;
  roomName: string;
  hostelId: string;
  hostelName: string;
  area: string;
  address: string;
  gender: string;
  rent: number;
  seatsTotal: number | null;
  seatsAvailable: number | null;
  ac: boolean;
  image: string | null;
  facilities: string[];
  description: string;
  floor?: string;
  rating?: number | null;
  raw?: unknown;
}

export interface Seat {
  id: string;
  label: string;
  status: string;
  available: boolean;
  raw?: unknown;
}

export interface RoomDetail extends Room {
  images: string[];
  seats: Seat[];
  rules?: string[];
}

export interface RoomFilters {
  q?: string;
  gender?: string;
  minRent?: number;
  maxRent?: number;
  ac?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

/* ── Hostels ─────────────────────────────────────────────────────────────── */

export interface HostelRoom extends Room {
  seats: Seat[];
  seatsLoaded: boolean;
}

export interface Hostel {
  id: string;
  name: string;
  area: string;
  address: string;
  description: string;
  image: string | null;
  gender: string;
  facilities: string[];
  isActive: boolean;
  roomsCount: number | null;
  seatsTotal: number | null;
  seatsAvailable: number | null;
  managerName: string;
  managerEmail: string;
  managerId: string;
  rooms: HostelRoom[];
  raw?: unknown;
}

export interface HostelPayload {
  name: string;
  area: string;
  address: string;
  description: string;
  image: string | null;
  gender: string;
  facilities: string[];
}

export interface RoomPayload {
  hostelId: string;
  name: string;
  rent: number;
  gender: string;
  ac: boolean;
  floor?: string;
}

export interface SeatPayload {
  roomId?: string;
  label: string;
  status: string;
}

/* ── Bookings & payments ─────────────────────────────────────────────────── */

export type BookingStatus =
  | "HOLD"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED"
  | "EXPIRED"
  | "UNKNOWN";

export interface Booking {
  id: string;
  status: BookingStatus;
  rawStatus: string;
  paymentStatus: string;
  holdExpiresAt: string | null;
  startDate: string | null;
  months: number;
  monthlyRent: number;
  totalAmount: number;
  seatLabel: string;
  seatId: string;
  roomId: string;
  roomName: string;
  hostelId: string;
  hostelName: string;
  area: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  note: string | null;
  createdAt: string | null;
  paidAt: string | null;
  raw?: unknown;
}

export interface BookingPermissions {
  canPay: boolean;
  canEdit: boolean;
  canCancel: boolean;
  canDelete: boolean;
  holdExpired: boolean;
  isHolding: boolean;
  isAwaitingApproval: boolean;
  isApproved: boolean;
  isTerminal: boolean;
}

export interface Payment {
  id: string;
  transactionId: string;
  bookingId: string;
  studentName: string;
  studentEmail: string;
  hostelName: string;
  roomName: string;
  amount: number;
  method: string;
  status: string;
  refundStatus: string;
  createdAt: string | null;
  paidAt: string | null;
  raw?: unknown;
}

/* ── Stats ───────────────────────────────────────────────────────────────── */

export interface StudentStats {
  activeBooking: Booking | null;
  holdExpiresAt: string | null;
  totalPaid: number;
  totalBookings: number;
  completedBookings: number;
  pendingPayments: number;
}

export interface OccupancyDatum {
  name: string;
  occupied: number;
  total: number;
}

export interface ChartDatum {
  label: string;
  value: number;
}

export interface ManagerStats {
  occupancyRate: number;
  occupiedSeats: number;
  totalSeats: number;
  pendingApprovals: number;
  pendingApprovalsList: Booking[];
  revenue: number;
  monthlyRevenue: number;
  hostels: number;
  rooms: number;
  occupancy: OccupancyDatum[];
  revenueByMonth: ChartDatum[];
}

export interface RoleCount {
  role: string;
  count: number;
}

export interface AdminStats {
  usersByRole: RoleCount[];
  totalUsers: number;
  bookingChart: ChartDatum[];
  totalBookings: number;
  revenue: number;
  revenueByMonth: ChartDatum[];
  totalHostels: number | null;
}

/* ── Admin ───────────────────────────────────────────────────────────────── */

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string | null;
  image: string | null;
  raw?: unknown;
}

export interface AdminListParams {
  search?: string;
  role?: string;
  status?: string;
  page?: number;
  limit?: number;
}

/* ── API result wrappers ─────────────────────────────────────────────────── */

export interface ListResult<T> {
  items: T[];
  meta: PaginationMeta;
}
