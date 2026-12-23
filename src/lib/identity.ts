import type { Role } from "./types";

export function normalizeRole(value: unknown): Role {
  const raw = String(value ?? "").trim().toUpperCase();
  if (raw.includes("ADMIN")) return "ADMIN";
  if (raw.includes("MANAGER") || raw.includes("TEACHER") || raw.includes("OWNER") || raw.includes("HOST")) {
    return "MANAGER";
  }
  return "STUDENT";
}

export function roleLabel(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "MANAGER":
      return "Manager";
    default:
      return "Student";
  }
}

export function roleHomePath(role: Role): string {
  return `/dashboard/${role.toLowerCase()}`;
}

/** Returns which role a /dashboard path belongs to, or null for shared pages. */
export function requiredRoleForPath(pathname: string): Role | null {
  const sections: Array<[string, Role]> = [
    ["/dashboard/student", "STUDENT"],
    ["/dashboard/manager", "MANAGER"],
    ["/dashboard/admin", "ADMIN"],
  ];
  for (const [prefix, role] of sections) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return role;
  }
  return null;
}

/** Normalises the gender vocabulary used by rooms and profiles. */
export function normalizeGender(value: unknown): string {
  const raw = String(value ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (!raw) return "";
  if (["MALE", "BOY", "BOYS", "M", "MAN", "MEN"].includes(raw)) return "MALE";
  if (["FEMALE", "GIRL", "GIRLS", "F", "WOMAN", "WOMEN"].includes(raw)) return "FEMALE";
  if (["ANY", "COED", "CO_ED", "MIXED", "ALL", "UNISEX"].includes(raw)) return "ANY";
  if (["OTHER", "NON_BINARY", "PREFER_NOT_TO_SAY"].includes(raw)) return "OTHER";
  return raw;
}

export function genderLabelOf(value: unknown): string {
  switch (normalizeGender(value)) {
    case "MALE":
      return "Boys";
    case "FEMALE":
      return "Girls";
    case "ANY":
      return "Co-ed";
    case "OTHER":
      return "Other";
    default:
      return "Any";
  }
}

export function genderMatchesRoom(studentGender: string, roomGender: string): boolean {
  const room = normalizeGender(roomGender);
  if (!room || room === "ANY") return true;
  const student = normalizeGender(studentGender);
  return student !== "" && student === room;
}
