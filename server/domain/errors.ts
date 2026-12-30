/** Validation failure that should surface to the user as a 400. */
export class ValidationError extends Error {}

/** State conflict such as a duplicate jersey number or email (409). */
export class ConflictError extends Error {}

/** Missing resource (404). */
export class NotFoundError extends Error {}
