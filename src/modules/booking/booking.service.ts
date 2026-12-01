import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { JwtUserPayload } from "../auth/auth.interface";
import type { EventRow } from "../event/event.interface";
import type { BookingRow, UserBooking } from "./booking.interface";
import type { CreateBookingInput } from "./booking.validation";

const bookTickets = async (input: CreateBookingInput, user: JwtUserPayload): Promise<BookingRow> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query<EventRow & { has_started: boolean }>(`
            SELECT *, date <= clock_timestamp() AS has_started
            FROM events
            WHERE id = $1
            FOR UPDATE
        `, [input.event_id]);
        const event = eventResult.rows[0];

        if (!event) {
            throw new AppError(404, "Event not found");
        }
        if (event.organizer_id === user.id) {
            throw new AppError(403, "Organizers cannot book tickets for their own events");
        }
        if (event.has_started) {
            throw new AppError(400, "Cannot book tickets for an event that has already started");
        }
        if (event.available_seats < input.tickets_booked) {
            throw new AppError(400, "Insufficient available seats for this event");
        }

        await client.query(`
            UPDATE events
            SET available_seats = available_seats - $1, updated_at = NOW()
            WHERE id = $2
        `, [input.tickets_booked, input.event_id]);

        const bookingResult = await client.query<BookingRow>(`
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
            VALUES ($1, $2, $3, $4::numeric * $5::numeric, 'confirmed')
            RETURNING *
        `, [input.event_id, user.id, input.tickets_booked, event.price, input.tickets_booked]);

        await client.query("COMMIT");
        return bookingResult.rows[0]!;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getMyBookings = async (user: JwtUserPayload): Promise<UserBooking[]> => {
    const { rows } = await pool.query<UserBooking>(`
        SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings AS b
        JOIN events AS e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC
    `, [user.id]);

    return rows;
}

const cancelBooking = async (bookingId: number, user: JwtUserPayload): Promise<BookingRow> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const initialBooking = await client.query<{ event_id: number }>(`
            SELECT event_id
            FROM bookings
            WHERE id = $1
        `, [bookingId]);
        const eventId = initialBooking.rows[0]?.event_id;

        if (eventId === undefined) {
            throw new AppError(404, "Booking not found");
        }

        const eventResult = await client.query<{ has_started: boolean }>(`
            SELECT date <= clock_timestamp() AS has_started
            FROM events
            WHERE id = $1
            FOR UPDATE
        `, [eventId]);

        if (!eventResult.rows[0]) {
            throw new AppError(404, "Booking not found");
        }

        const bookingResult = await client.query<BookingRow>(`
            SELECT *
            FROM bookings
            WHERE id = $1
            FOR UPDATE
        `, [bookingId]);
        const booking = bookingResult.rows[0];

        if (!booking) {
            throw new AppError(404, "Booking not found");
        }
        if (booking.attendee_id !== user.id) {
            throw new AppError(403, "Forbidden: you can only cancel your own bookings");
        }
        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking is already cancelled");
        }
        if (eventResult.rows[0].has_started) {
            throw new AppError(400, "Cannot cancel a booking after the event has started");
        }

        const cancelledResult = await client.query<BookingRow>(`
            UPDATE bookings
            SET status = 'cancelled', updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [bookingId]);

        await client.query(`
            UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2
        `, [booking.tickets_booked, eventId]);

        await client.query("COMMIT");
        return cancelledResult.rows[0]!;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


export const bookingService = {
    bookTickets,
    getMyBookings,
    cancelBooking,
}
