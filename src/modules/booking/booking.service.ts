import type { JwtUserPayload } from "../auth/auth.interface";
import type { CreateEventInput } from "../event/event.validation";

const bookTickets = async (input: CreateEventInput, user: JwtUserPayload) => {

}

const getMyBookings = async (user: JwtUserPayload) => {

}

const cancelBooking = async (bookingId: number, user: JwtUserPayload) => {

}


export const bookingService = {
    bookTickets,
    getMyBookings,
    cancelBooking,
}
