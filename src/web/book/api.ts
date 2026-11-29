import type { ConflictBody, CreateBookingInput, ValidationErrorBody } from '../../shared/booking-create.ts';
import type { BookingView } from '../../shared/types.ts';
import { ApiError } from '../api.ts';

export type PostResult =
  | { kind: 'created'; booking: BookingView }
  | { kind: 'invalid'; body: ValidationErrorBody }
  | { kind: 'conflict'; body: ConflictBody };

export async function postBooking(input: CreateBookingInput): Promise<PostResult> {
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data: unknown = await res.json().catch(() => null);
  if (res.status === 201) return { kind: 'created', booking: data as BookingView };
  if (res.status === 400) return { kind: 'invalid', body: data as ValidationErrorBody };
  if (res.status === 409) return { kind: 'conflict', body: data as ConflictBody };
  throw new ApiError(res.status, (data as { error?: string } | null)?.error ?? res.statusText);
}
