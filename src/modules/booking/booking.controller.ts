import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";

const createBooking = async (req: Request, res: Response) => {
    const user = req.user;
    if (!user) {
        throw new AppError(401, "Unauthorized");
    }
    const result = await bookingService.bookTickets(req.body, user);
    sendResponse(res, 201, "Tickets booked successfully", result);
};

const getMyBookings = async (req: Request, res: Response) => {
    const user = req.user;
    if (!user) {
        throw new AppError(401, "Unauthorized");
    }
    const result = await bookingService.getMyBookings(user);
    sendResponse(res, 200, "Bookings retrieved successfully", result);
};

const cancelBooking = async (req: Request, res: Response) => {
    const user = req.user;
    if (!user) {
        throw new AppError(401, "Unauthorized");
    }

    const rawId = req.params.id;
    if (typeof rawId !== "string" || !/^[1-9]\d*$/.test(rawId)) {
        throw new AppError(400, "Invalid booking id");
    }
    const bookingId = Number(rawId);
    if (!Number.isSafeInteger(bookingId) || bookingId > 2147483647) {
        throw new AppError(400, "Invalid booking id");
    }

    const result = await bookingService.cancelBooking(bookingId, user);
    sendResponse(res, 200, "Booking cancelled successfully", result);
};

export const bookingController = {
    createBooking,
    getMyBookings,
    cancelBooking,
}