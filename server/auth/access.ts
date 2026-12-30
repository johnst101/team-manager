import type { Role } from "../repositories/playerRepository";

/** Managers and co-managers may edit the roster. */
export function canManageRoster(role: Role): boolean {
  return role === "MANAGER" || role === "CO_MANAGER";
}

/** Managers and co-managers may enter game statistics (milestone 4). */
export function canEnterStats(role: Role): boolean {
  return role === "MANAGER" || role === "CO_MANAGER";
}
