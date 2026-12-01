import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { JwtUserPayload } from "../auth/auth.interface";
import type { EventRow } from "./event.interface";
import { UPDATABLE_EVENT_FIELDS, type CreateEventInput, type UpdateEventInput } from "./event.validation";

const createEventIntoDB = async (eventData: CreateEventInput, organizerId: string | number): Promise<EventRow> => {
    const { rows } = await pool.query<EventRow>(`
        INSERT INTO events
        (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        values ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        returning *
        `
        , [
            eventData.title,
            eventData.description,
            eventData.category,
            eventData.date,
            eventData.location,
            eventData.total_seats,
            eventData.price,
            organizerId
        ])
    return rows[0]!;
}

const getAllEventsFromDB = async (search?: string): Promise<EventRow[]> => {
    if (search) {
        const { rows } = await pool.query<EventRow>(`
            SELECT * FROM events
            WHERE title ILIKE $1 OR description ILIKE $1 
            ORDER BY created_at DESC, id DESC
        `, [`%${search}%`]);
        return rows || [];
    }
    const { rows } = await pool.query<EventRow>(`
        SELECT * FROM events
        ORDER BY created_at DESC, id DESC
    `);
    return rows || [];
};

const getEventByIdFromDB = async (eventId: string): Promise<EventRow | null> => {
    const { rows } = await pool.query<EventRow>(`
        SELECT
        events.*,
        json_build_object(
            'id', users.id,
            'name', users.name,
            'email', users.email
        ) AS organizer
        FROM events
        JOIN users ON events.organizer_id = users.id
        WHERE events.id = $1
    `, [eventId]);
    return rows[0] || null;
}


const updateEventInDB = async (eventId: string, eventData: UpdateEventInput, user: JwtUserPayload): Promise<EventRow> => {
    const updatedFields = UPDATABLE_EVENT_FIELDS.filter((field) => eventData[field] !== undefined);

    if (updatedFields.length === 0) {
        throw new AppError(400, "At least one updatable field must be provided");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query<EventRow>(`
                SELECT * FROM events
                WHERE id = $1
                FOR UPDATE
            `,
            [eventId]
        );

        const event = eventResult.rows[0];
        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (user.role !== "organizer" || event.organizer_id !== user.id) {
            throw new AppError(403, "Forbidden: you can only modify your own events");
        }

        const values: unknown[] = [];

        const assignments = updatedFields.map((field) => {
            values.push(eventData[field]);

            return `${field} = $${values.length}`;
        });

        if (eventData.total_seats !== undefined) {
            const soldResult = await client.query<{ sold: string }>(
                `
                    SELECT COALESCE(SUM(tickets_booked), 0) AS sold
                    FROM bookings
                    WHERE event_id = $1 AND status = 'confirmed'
                `,
                [eventId]
            );
            const sold = Number(soldResult.rows[0]?.sold ?? 0);

            if (eventData.total_seats < sold) {
                throw new AppError(400, "total_seats cannot be less than tickets already sold");
            }

            values.push(eventData.total_seats - sold);
            assignments.push(`available_seats = $${values.length}`);
        }

        values.push(eventId);
        const updateResult = await client.query<EventRow>(
            `
                UPDATE events
                SET ${assignments.join(", ")}, updated_at = NOW()
                WHERE id = $${values.length}
                RETURNING *
            `,
            values
        );

        await client.query("COMMIT");
        return updateResult.rows[0]!;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const deleteEventFromDB = async (eventId: string, user: JwtUserPayload): Promise<void> => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const eventResult = await client.query<EventRow>(`
                SELECT * FROM events
                WHERE id = $1
                FOR UPDATE
            `,
            [eventId]
        );

        const event = eventResult.rows[0];
        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (user.role !== "organizer" || event.organizer_id !== user.id) {
            throw new AppError(403, "Forbidden: you can only delete your own events");
        }

        const confirmedBookings = await client.query<{ count: string }>(`
                SELECT COUNT(*) AS count
                FROM bookings
                WHERE event_id = $1 AND status = 'confirmed'
            `,
            [eventId]
        );

        if (Number(confirmedBookings.rows[0]?.count ?? 0) > 0) {
            throw new AppError(400, "Cannot delete event with confirmed bookings");
        }

        await client.query(
            `
                DELETE FROM events
                WHERE id = $1
            `,
            [eventId]
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getEventByIdFromDB,
    updateEventInDB,
    deleteEventFromDB,
}