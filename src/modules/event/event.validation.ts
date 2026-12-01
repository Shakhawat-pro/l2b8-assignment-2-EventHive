import { z } from "zod";

const MAX_PRICE = 99999999.99; // NUMERIC(10, 2)

const requiredText = (field: string, max = 255) => z
  .string({ error: `${field} is required and must be a string` })
  .trim()
  .min(1, `${field} cannot be empty`)
  .max(max, `${field} must be at most ${max} characters`);

const dateField = z
  .string({ error: "date is required and must be a valid date string" })
  .trim()
  .refine((v) => v.length > 0 && !Number.isNaN(Date.parse(v)), "date must be a valid date")
  .transform((v) => new Date(v).toISOString());

// Allow numbers or numeric strings like "1500.00"
const toNumber = (v: unknown) =>
  typeof v === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? Number(v) : v;

const totalSeatsField = z.preprocess(toNumber, z
  .number({ error: "total_seats is required and must be a number" })
  .int("total_seats must be an integer")
  .min(1, "total_seats must be greater than 0")
  .max(2147483647, "total_seats is too large"),
);

const priceField = z.preprocess(toNumber, z
  .number({ error: "price is required and must be a number" })
  .min(0, "price must be 0 or greater")
  .max(MAX_PRICE, "price is too large")
  .refine(
    (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6,
    "price can have at most 2 decimal places",
  ),
);

export const createEventSchema = z.object({
  title: requiredText("title"),
  description: requiredText("description", 5000),
  category: requiredText("category", 100),
  date: dateField,
  location: requiredText("location"),
  total_seats: totalSeatsField,
  price: priceField,
});

export const UPDATABLE_EVENT_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => UPDATABLE_EVENT_FIELDS.some((key) => data[key] !== undefined), {
    message: "At least one updatable field must be provided",
    path: ["body"],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
