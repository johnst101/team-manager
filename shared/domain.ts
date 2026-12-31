/**
 * Position order is significant: it is the canonical display/selection order
 * for the position picker. Keep in sync with the Prisma `Position` enum.
 */
export const POSITIONS = [
  "P",
  "C",
  "1B",
  "2B",
  "SS",
  "3B",
  "LF",
  "LCF",
  "RCF",
  "RF",
] as const;

export type Position = (typeof POSITIONS)[number];

export const POSITION_LABELS: Record<Position, string> = {
  P: "P — Pitcher",
  C: "C — Catcher",
  "1B": "1B — First Base",
  "2B": "2B — Second Base",
  SS: "SS — Shortstop",
  "3B": "3B — Third Base",
  LF: "LF — Left Field",
  LCF: "LCF — Left Center Field",
  RCF: "RCF — Right Center Field",
  RF: "RF — Right Field",
};

export const BATTING_SIDES = ["R", "L", "S"] as const;
export type BattingSide = (typeof BATTING_SIDES)[number];

export const BATTING_SIDE_LABELS: Record<BattingSide, string> = {
  R: "Right",
  L: "Left",
  S: "Switch",
};

export const THROWING_HANDS = ["R", "L"] as const;
export type ThrowingHand = (typeof THROWING_HANDS)[number];

export const THROWING_HAND_LABELS: Record<ThrowingHand, string> = {
  R: "Right",
  L: "Left",
};

export const MIN_POSITION_PREFERENCES = 2;

export const ROLES = ["MANAGER", "CO_MANAGER", "PLAYER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  MANAGER: "Manager",
  CO_MANAGER: "Co-manager",
  PLAYER: "Player",
};

export const RSVP_STATUSES = ["GOING", "NOT_GOING"] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const RSVP_STATUS_LABELS: Record<RsvpStatus, string> = {
  GOING: "Going",
  NOT_GOING: "Not going",
};

export const GAME_STATUSES = ["SCHEDULED", "CANCELLED"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export const GAME_SOURCES = ["LEAGUE_FEED", "MANUAL"] as const;
export type GameSource = (typeof GAME_SOURCES)[number];

/** Signed-in user info carried in the session token. */
export interface SessionUser {
  id: string;
  name: string;
  role: Role;
}
