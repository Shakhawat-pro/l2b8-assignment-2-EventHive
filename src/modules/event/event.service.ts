import { pool } from "../../config/db";
import type { EventRow } from "./event.interface";
import type { CreateEventInput } from "./event.validation";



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

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB
}