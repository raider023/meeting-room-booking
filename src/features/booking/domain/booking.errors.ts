import { DomainError } from '../../../shared/lib/errors/index.ts';

export class InvalidSlotError extends DomainError {}
export class PastTimeBookingError extends DomainError {}
export class BookingConflictError extends DomainError {}
export class BookingNotFoundError extends DomainError {}
