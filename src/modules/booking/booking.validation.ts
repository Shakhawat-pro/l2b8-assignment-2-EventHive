import { z } from "zod";

const toNumber = (v: unknown) => (typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : v);

const positiveInt = (field: string, label: string) => z.preprocess(toNumber, z
  .number({ error: `${field} is required and must be a number` })
  .int(`${field} must be an integer`)
  .min(1, label)
  .max(2147483647, `${field} is too large`),
);

export const createBookingSchema = z.object({
  event_id: positiveInt("event_id", "event_id must be a positive integer"),
  tickets_booked: positiveInt("tickets_booked", "Must be at least 1"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
