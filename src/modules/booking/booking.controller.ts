import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { sendResponse } from "../../utils/sendResponse";

const createBooking = async (req: Request, res: Response) => {


}

const getMyBookings = async (req: Request, res: Response) => {

}

const cancelBooking = async (req: Request, res: Response) => {

}

export const bookingController = {
    createBooking,
    getMyBookings,
    cancelBooking,

}